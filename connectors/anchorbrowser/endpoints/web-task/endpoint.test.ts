import {
    assert,
    assertAlmostEquals,
    assertEquals,
    assertThrows,
} from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadEndpoint,
    loadFixture,
    replayFetch,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "anchorbrowser#tools/perform-web-task";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const SESSION = "https://api.anchorbrowser.io/v1/sessions/SESSION1";

const TASK_BODY = {
    url: "https://example.com",
    prompt: "Return the main heading of this page.",
    max_steps: 5,
};
const TASK: RunInput = { body: TASK_BODY };
/** The task of the two chains recorded on 2026-12-29. */
const LONG_TASK: RunInput = {
    body: {
        url: "https://books.toscrape.com",
        prompt: "Open the first ten books on this page one after another, " +
            "and for each one return its title, price, availability and " +
            "the full product description.",
        max_steps: 30,
    },
};

/**
 * Replay a chain and record every call the lifecycle actually issues, with
 * the body it sent. The whole point of this lifecycle is the session DELETE
 * and the receipt read at the end, so a test must know that the lifecycle
 * made every recorded call and no other. The shared replay transport alone
 * cannot say so: it does not fail on a call left unmade, and the call it
 * refuses (one the chain does not hold, or one out of order) only rejects,
 * which this lifecycle survives like any failed call. `assertConsumed`
 * checks both: the replay refused no call, and it served the whole chain.
 * `failOn` makes the transport throw for a call (a connection reset)
 * without consuming the chain; such a deliberate failure is not a refused
 * call. It is asked once per call, so it may count.
 *
 * The lifecycle keeps a run alive through a failed call, and replay naps are
 * instant, so a chain that no longer matches would spin until `runMs`. The
 * nap counter ends such a run after 60 ticks instead.
 */
async function engineFor(
    name: string,
    failOn?: (call: string) => boolean,
    issued: string[] = [],
) {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}${name}.json`);
    const url = unit.doc.request.url;
    const served = replayFetch(fixture, {
        "request.url": url,
        "request.origin": new URL(url).origin,
    });
    const counts = { served: 0, naps: 0 };
    const refused: string[] = [];
    const bodies: unknown[] = [];
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: async (target, init) => {
                const call = `${init?.method ?? "GET"} ${String(target)}`;
                issued.push(call);
                bodies.push(
                    typeof init?.body === "string"
                        ? JSON.parse(init.body)
                        : undefined,
                );
                if (failOn?.(call)) throw new TypeError("connection reset");
                try {
                    const response = await served(target, init);
                    counts.served++;
                    return response;
                } catch (error) {
                    refused.push(`${call}: ${String(error)}`);
                    throw error;
                }
            },
        }),
        sleep: () =>
            ++counts.naps > 60
                ? Promise.reject(new Error("the run did not settle"))
                : Promise.resolve(),
    }).load(unit);
    const assertConsumed = () => {
        assertEquals(
            refused,
            [],
            "the lifecycle issued a call the chain does not hold",
        );
        assertEquals(
            counts.served,
            fixture.calls.length,
            `every recorded call must be made, got: ${issued.join(", ")}`,
        );
    };
    return { loaded, fixture, issued, bodies, assertConsumed };
}

async function replay(
    name: string,
    input: RunInput,
    failOn?: (call: string) => boolean,
    issued: string[] = [],
) {
    const run = await engineFor(name, failOn, issued);
    const result = await run.loaded.run(input);
    run.assertConsumed();
    return { result, issued, bodies: run.bodies };
}

/** Fails the first call that matches, and only that one. */
function once(match: (call: string) => boolean) {
    let fired = false;
    return (call: string) => {
        if (fired || !match(call)) return false;
        fired = true;
        return true;
    };
}

/** Nothing that reaches the session may be handed to the caller, and the
 *  receipt is plucked out of the output. */
function assertNoLeak(output: Json) {
    const text = JSON.stringify(output);
    for (const leak of ["credits_used", "SESSION1", "sessionId", "cdp_url"]) {
        assert(!text.includes(leak), `output must not carry ${leak}`);
    }
}

Deno.test(`${ID} the replay check: a call the chain does not hold fails it, also when the lifecycle survives the call`, async () => {
    // This chain ends at the session DELETE. Without the transport failure
    // its test injects, the stop's receipt reads are calls the chain does
    // not hold: the replay refuses each, the lifecycle survives that like
    // any failed call, and every recorded call was still made.
    const run = await engineFor("synthetic-task-stop-receipt-unread");
    const started = await run.loaded.start(TASK);
    assert(started.kind === "RUNNING");
    const stopped = await run.loaded.stop(TASK, started.state);
    assert(stopped.kind === "UNRESOLVED");
    assertEquals(run.issued.length, run.fixture.calls.length + 4);
    assertThrows(
        () => run.assertConsumed(),
        Error,
        "the lifecycle issued a call the chain does not hold",
    );

    // and a recorded call left unmade fails it as well
    const short = await engineFor("task-stopped");
    await short.loaded.start(LONG_TASK);
    assertThrows(
        () => short.assertConsumed(),
        Error,
        "every recorded call must be made",
    );
});

Deno.test(`${ID} succeeded (recorded 2026-12-07): ends its browser, settles on the session's own credits_used`, async () => {
    const body = {
        ...TASK_BODY,
        output_schema: {
            type: "object",
            properties: { heading: { type: "string" } },
            required: ["heading"],
        },
    };
    const { result, issued, bodies } = await replay("task-succeeded", { body });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // The replay matches a call by method and URL only, so the controls
    // the lifecycle rests on are checked here: the browser is created
    // without a recording, capped at 15 minutes and 2 idle minutes, and
    // the task is sent into that browser, asynchronously.
    assertEquals(issued.slice(0, 2), [
        "POST https://api.anchorbrowser.io/v1/sessions",
        "POST https://api.anchorbrowser.io/v1/tools/perform-web-task?sessionId=SESSION1",
    ]);
    assertEquals(bodies[0], {
        session: {
            recording: { active: false },
            timeout: { max_duration: 15, idle_timeout: 2 },
        },
    });
    assertEquals(bodies[1], { ...body, async: true });
    // the session was ended BEFORE its cost was read
    assertEquals(issued.slice(-2), [`DELETE ${SESSION}`, `GET ${SESSION}`]);
    // the vendor's claim wins; the modeled lines are the cross-check
    assertEquals(result.usage.credits, { default: 0.11019 });
    assertEquals(result.usage.evidence, {
        ai_step: 2,
        browser_time: 13,
        browser: 1,
    });
    const derived = result.usage.mismatch?.derived?.default;
    assert(derived !== undefined, "derived fold reported");
    assertAlmostEquals(derived, 0.01 + 2 * 0.05 + 13 * 0.05 / 3600, 1e-12);
    assert(Math.abs(derived - 0.11019) < 0.0001, "example.com: no data");

    const output = result.output as Record<string, unknown>;
    assertEquals(output.status, "COMPLETED");
    assertEquals(output.browser_seconds, 13);
    assertEquals(output.billed_steps, 2);
    const answer = output.result as Record<string, unknown>;
    assertEquals(answer.status, "success");
    assertEquals(answer.result, '{"heading": "Example Domain"}');
    assertNoLeak(result.output);
});

Deno.test(`${ID} out of steps (recorded 2026-12-07): the workflow completes with result.status "error" and is billed`, async () => {
    const { result } = await replay("task-out-of-steps", {
        body: {
            url: "https://example.com",
            prompt: "Click the Learn more link, then open three more pages " +
                "from there and return the title of the last one.",
            max_steps: 1,
        },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.credits, { default: 0.11015 });
    // max_steps 1 still billed 2 steps: the reason the estimate adds one
    assertEquals(result.usage.evidence.ai_step, 2);
    const answer = (result.output as Record<string, unknown>).result as Record<
        string,
        unknown
    >;
    assertEquals(answer.status, "error");
    assert(String(answer.result).includes("one-step limit"));
});

Deno.test(`${ID} the browser ends under the agent (recorded 2026-12-29): the steps come from the session's receipt, not the task`, async () => {
    const { result, issued } = await replay("task-browser-ended", LONG_TASK);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // the workflow still COMPLETES, with an error result and no steps of
    // its own: only the session says what was billed
    const output = result.output as Record<string, unknown>;
    assertEquals(output.status, "COMPLETED");
    assertEquals(output.result, {
        status: "error",
        result: "The session ended while the agent was running",
        error: "The session ended while the agent was running",
    });
    assertEquals(output.billed_steps, 6);
    assertEquals(result.usage.credits, { default: 0.31189 });
    assertEquals(result.usage.evidence, {
        ai_step: 6,
        browser_time: 26,
        browser: 1,
    });
    // on pages with images the claim runs above the three lines: the
    // receipt carries data transfer, which no line models
    const derived = result.usage.mismatch?.derived?.default;
    assert(derived !== undefined, "derived fold reported");
    assertAlmostEquals(0.31189 - derived, 0.00153, 0.00001);
    // the session had already ended: the DELETE answers 200 all the same
    assertEquals(issued.slice(-2), [`DELETE ${SESSION}`, `GET ${SESSION}`]);
    assertNoLeak(result.output);
});

Deno.test(`${ID} stop (recorded 2026-12-29): ends the browser and settles what Anchor charged for the steps taken`, async () => {
    const run = await engineFor("task-stopped");
    const started = await run.loaded.start(LONG_TASK);
    assert(started.kind === "RUNNING");
    const stopped = await run.loaded.stop(LONG_TASK, started.state);
    assert(stopped.kind === "COMPLETED", "a stop settles, it is not void");
    run.assertConsumed();
    assertEquals(run.issued.slice(-2), [`DELETE ${SESSION}`, `GET ${SESSION}`]);
    assertEquals(stopped.httpStatus, 200);
    assertEquals(stopped.isProviderError, false);
    assertEquals(stopped.usage.credits, { default: 0.26146 });
    assertEquals(stopped.usage.evidence, {
        ai_step: 5,
        browser_time: 23,
        browser: 1,
    });
    const output = stopped.output as Record<string, unknown>;
    assertEquals(output.status, "STOPPED");
    assertEquals(
        (output.result as Record<string, unknown>).status,
        "error",
    );
    assertEquals(output.billed_steps, 5);
    assertNoLeak(stopped.output);
});

Deno.test(`${ID} workflow failed: the browser is ended and the run settles what the session cost`, async () => {
    const { result, issued } = await replay(
        "synthetic-task-workflow-failed",
        TASK,
    );
    // Anchor charges per session, so a failed workflow is billed like any
    // other; a non-2xx here would force the run to zero
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.credits, { default: 0.2106 });
    assertEquals(result.usage.evidence, {
        ai_step: 4,
        browser_time: 40,
        browser: 1,
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.status, "FAILED");
    assertEquals(output.result, {
        status: "error",
        result: "Maximum number of steps exceeded",
        error: "Maximum number of steps exceeded",
    });
    assertEquals(issued.slice(-2), [`DELETE ${SESSION}`, `GET ${SESSION}`]);
});

Deno.test(`${ID} status unreadable: the run is over, the browser is ended and its receipt settles`, async () => {
    const { result } = await replay("synthetic-task-status-unreadable", TASK);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.06009 });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.status, "FAILED");
    const answer = output.result as Record<string, unknown>;
    assertEquals(answer.status, "error");
    assert(String(answer.result).includes("404"));
    // the vendor's words stay out: a refusal can be about the operator
    assert(!String(answer.result).includes("Workflow not found"));
});

Deno.test(`${ID} browser limit: no browser was created, nothing else is called, the operator's limit stays private`, async () => {
    const { result, issued } = await replay(
        "synthetic-task-browser-limit",
        TASK,
    );
    assertEquals(issued.length, 1);
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // the whole output: no `raw`, no word of the operator's quota
    assertEquals(result.output, {
        code: "provider_unavailable",
        message: "Anchor Browser is at capacity. Retry in a minute.",
    });
});

Deno.test(`${ID} wrong key (recorded 2026-12-29): the operator's key problem reads as provider_unavailable`, async () => {
    const { result, issued } = await replay("task-wrong-key", TASK);
    assertEquals(issued.length, 1);
    assertEquals(result.httpStatus, 401);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        code: "provider_unavailable",
        message: "Service temporarily unavailable. Retry later.",
    });
});

Deno.test(`${ID} submit rejected: the browser it created is ended before the error returns`, async () => {
    const { result, issued } = await replay(
        "synthetic-task-submit-rejected",
        TASK,
    );
    assertEquals(result.httpStatus, 400);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(issued.at(-1), `DELETE ${SESSION}`);
    // an error about the call itself passes through
    assertEquals(
        (result.output as Record<string, unknown>).message,
        "Invalid request",
    );
});

Deno.test(`${ID} submit fails at the transport: the run stays open, ends the browser and settles, and the task is never sent twice`, async () => {
    const { result, issued } = await replay(
        "synthetic-task-submit-throws",
        TASK,
        (call) => call.includes("/perform-web-task?sessionId="),
    );
    // not a retriable failure: Anchor may have accepted the task, and a
    // retry would start it a second time
    assertEquals(issued, [
        "POST https://api.anchorbrowser.io/v1/sessions",
        "POST https://api.anchorbrowser.io/v1/tools/perform-web-task?sessionId=SESSION1",
        `DELETE ${SESSION}`,
        `GET ${SESSION}`,
    ]);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.01003 });
    assertEquals(result.usage.evidence, {
        ai_step: 0,
        browser_time: 2,
        browser: 1,
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.status, "FAILED");
    assert(
        String((output.result as Record<string, unknown>).result).includes(
            "did not confirm the task submit",
        ),
    );
});

Deno.test(`${ID} submit answered 503 or without a workflow id: no verdict, so the run stays open and settles on the receipt`, async () => {
    for (
        const chain of [
            // a 5xx can follow an accepted task: not a refusal at zero
            "synthetic-task-submit-unavailable",
            "synthetic-task-submit-unnamed",
        ]
    ) {
        const { result, issued } = await replay(chain, TASK);
        // the task is sent once, the browser is ended, the receipt is read
        assertEquals(issued, [
            "POST https://api.anchorbrowser.io/v1/sessions",
            "POST https://api.anchorbrowser.io/v1/tools/perform-web-task?sessionId=SESSION1",
            `DELETE ${SESSION}`,
            `GET ${SESSION}`,
        ], chain);
        assertEquals(result.httpStatus, 200, chain);
        assertEquals(result.usage.credits, { default: 0.01003 }, chain);
        const output = result.output as Record<string, unknown>;
        assertEquals(output.status, "FAILED", chain);
        assert(
            String((output.result as Record<string, unknown>).result)
                .includes("did not confirm the task submit"),
            chain,
        );
        assertNoLeak(result.output);
    }
});

Deno.test(`${ID} submit unanswered and the browser cannot be ended at once: the poll ends it before it reads the receipt`, async () => {
    const firstEnd = once((call) => call.startsWith("DELETE "));
    const { result, issued } = await replay(
        "synthetic-task-submit-throws",
        TASK,
        // the submit gets no answer, and neither does the end in start
        (call) =>
            call.includes("/perform-web-task?sessionId=") || firstEnd(call),
    );
    assertEquals(issued.slice(2), [
        `DELETE ${SESSION}`,
        `DELETE ${SESSION}`,
        `GET ${SESSION}`,
    ]);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.01003 });
    assertEquals(
        (result.output as Record<string, unknown>).status,
        "FAILED",
    );
});

Deno.test(`${ID} transient status lookup: the run stays alive and still settles`, async () => {
    const { result } = await replay("synthetic-task-status-transient", TASK);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.11017 });
    assertEquals(result.usage.evidence, {
        ai_step: 2,
        browser_time: 12,
        browser: 1,
    });
});

Deno.test(`${ID} status lookup fails at the transport: the run stays alive and still settles`, async () => {
    const { result } = await replay(
        "task-succeeded",
        TASK,
        once((call) => call.endsWith("/WF1/status")),
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.11019 });
});

Deno.test(`${ID} submit rejected and the browser cannot be ended at once: the run stays open until Anchor confirms the end`, async () => {
    let ends = 0;
    const { result, issued } = await replay(
        "synthetic-task-submit-rejected",
        TASK,
        // the three attempts in start fail; the poll's attempt goes through
        (call) => call.startsWith("DELETE ") && ++ends <= 3,
    );
    assertEquals(
        issued.filter((call) => call.startsWith("DELETE ")).length,
        4,
    );
    // still the refusal's status, settled at zero; no run completes while
    // its browser may be up
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, unknown>).message,
        "Anchor refused the task, and its browser was ended.",
    );
});

Deno.test(`${ID} submit rate limited: the operator's limit reads as provider_unavailable, at once and when the browser ends later`, async () => {
    const neutral = {
        code: "provider_unavailable",
        message: "Anchor Browser is at capacity. Retry in a minute.",
    };
    // the browser ends at once: Anchor's own words are classified
    const atOnce = await replay("synthetic-task-submit-rate-limited", TASK);
    assertEquals(atOnce.result.httpStatus, 429);
    assertEquals(atOnce.result.usage, { credits: {}, evidence: {} });
    assertEquals(atOnce.result.output, neutral);

    // the three attempts in start fail and the poll ends the browser: only
    // the status was kept, and the answer is the same, with no `raw`
    let ends = 0;
    const later = await replay(
        "synthetic-task-submit-rate-limited",
        TASK,
        (call) => call.startsWith("DELETE ") && ++ends <= 3,
    );
    assertEquals(later.result.httpStatus, 429);
    assertEquals(later.result.usage, { credits: {}, evidence: {} });
    assertEquals(later.result.output, neutral);

    // and the same when the run is stopped instead
    ends = 0;
    const run = await engineFor(
        "synthetic-task-submit-rate-limited",
        (call) => call.startsWith("DELETE ") && ++ends <= 3,
    );
    const started = await run.loaded.start(TASK);
    assert(started.kind === "RUNNING");
    const stopped = await run.loaded.stop(TASK, started.state);
    assert(stopped.kind === "COMPLETED");
    run.assertConsumed();
    assertEquals(stopped.httpStatus, 429);
    assertEquals(stopped.usage, { credits: {}, evidence: {} });
    assertEquals(stopped.output, neutral);
});

Deno.test(`${ID} submit refused for the operator's account: provider_unavailable by status, at once, late, and whatever the wording`, async () => {
    const unavailable = {
        code: "provider_unavailable",
        message: "Service temporarily unavailable. Retry later.",
    };
    const atOnce = await replay("synthetic-task-submit-no-credits", TASK);
    assertEquals(atOnce.result.httpStatus, 402);
    assertEquals(atOnce.result.usage, { credits: {}, evidence: {} });
    assertEquals(atOnce.result.output, unavailable);

    let ends = 0;
    const later = await replay(
        "synthetic-task-submit-no-credits",
        TASK,
        (call) => call.startsWith("DELETE ") && ++ends <= 3,
    );
    assertEquals(later.result.httpStatus, 402);
    assertEquals(later.result.output, unavailable);

    // words that match none of Anchor's documented ones: the lifecycle
    // knows the status, and the words do not reach the caller
    const unworded = await replay(
        "synthetic-task-submit-refused-unworded",
        TASK,
    );
    assertEquals(unworded.result.httpStatus, 429);
    assertEquals(unworded.result.output, {
        code: "provider_unavailable",
        message: "Anchor Browser is at capacity. Retry in a minute.",
    });
});

Deno.test(`${ID} submit refused in words that name the session: the caller gets the connector's words, not the id`, async () => {
    const { result } = await replay(
        "synthetic-task-submit-session-gone",
        TASK,
    );
    assertEquals(result.httpStatus, 410);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Anchor refused the task, and its browser was ended.",
        raw: { error: "Anchor refused the task, and its browser was ended." },
    });
    assertNoLeak(result.output);
});

Deno.test(`${ID} workflow failed, receipt unread, then the status lookup fails: the run does not wait for an answer`, async () => {
    let statusReads = 0;
    const { result, issued } = await replay(
        "synthetic-task-failed-receipt-retry",
        TASK,
        // the second status read gets no answer
        (call) => call.endsWith("/WF1/status") && ++statusReads === 2,
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.2106 });
    // settled on the tick after the failed receipt read, not at runMs
    assertEquals(
        issued.filter((call) => call.endsWith("/WF1/status")).length,
        2,
    );
    assertEquals(
        issued.filter((call) => call.startsWith("DELETE ")).length,
        1,
    );
    const output = result.output as Record<string, unknown>;
    assertEquals(output.status, "FAILED");
    assertEquals(
        (output.result as Record<string, unknown>).result,
        "The task did not complete, so its browser was ended.",
    );
});

Deno.test(`${ID} estimate: max_steps + 1 steps, the browser, and the 15 minute session cap`, async () => {
    const unit = await testSealedUnit(ID);
    const usage = await estimateEndpoint(unit, TASK);
    assertEquals(usage.evidence, { ai_step: 6, browser_time: 900, browser: 1 });
    assertAlmostEquals(
        usage.credits.default,
        0.01 + 6 * 0.05 + 900 * 0.05 / 3600,
        1e-12,
    );
});

Deno.test(`${ID} input: max_steps is required, capped at 120, and described in the compiled doc`, async () => {
    const unit = await testSealedUnit(ID);
    for (const max_steps of [undefined, 0, 121]) {
        const body: Record<string, Json> = {
            url: "https://example.com",
            prompt: "Return the main heading of this page.",
        };
        if (max_steps !== undefined) body.max_steps = max_steps;
        let rejected = false;
        try {
            await runEndpoint({ unit, input: { body }, mode: "replay" });
        } catch (error) {
            rejected = String(error).includes("INVALID_INPUT");
        }
        assert(rejected, `max_steps ${max_steps} must be rejected`);
    }
    // the binding describes the field itself: the mirror's text names the
    // vendor default, which is not true of the required, capped field, and
    // the one cost-setting field must not reach the catalog undescribed
    const body = unit.doc.input.schema.body as unknown as {
        properties: Record<string, { description?: string }>;
    };
    assert(
        body.properties.max_steps.description?.includes("from 1 to 120"),
        "max_steps keeps a description in the compiled doc",
    );
    for (const [field, schema] of Object.entries(body.properties)) {
        assert(schema.description, `${field} is described`);
    }
});

Deno.test(`${ID} input: fields that would break tenancy, pricing or secrecy are refused, not forwarded`, async () => {
    const unit = await testSealedUnit(ID);
    const extras: Record<string, Json> = {
        model: "gpt-5.6-sol",
        agent: "anthropic-cua",
        provider: "openai",
        human_intervention: true,
        secret_values: { password: "hunter2" },
        tags: ["mine"],
        sessionId: "someone-elses-session",
    };
    const inputs: RunInput[] = [
        ...Object.entries(extras).map(([field, value]) => ({
            body: { ...TASK_BODY, [field]: value },
        })),
        // the query parameter the vendor reads the session from
        { body: TASK_BODY, queryParams: { sessionId: "someone-elses" } },
    ];
    for (const input of inputs) {
        let rejected = false;
        try {
            await runEndpoint({ unit, input, mode: "replay" });
        } catch (error) {
            rejected = String(error).includes("INVALID_INPUT");
        }
        assert(rejected, `${JSON.stringify(input)} must be rejected`);
    }
    // the passing near-twins: the plain task, and a vendor field that
    // changes neither price nor tenancy
    await assertInputAccepted({ unit, input: TASK, mode: "replay" });
    await assertInputAccepted({
        unit,
        input: { body: { ...TASK_BODY, llm_timeout: 120 } },
        mode: "replay",
    });
});

Deno.test(`${ID} input: the start page must be http or https`, async () => {
    const unit = await testSealedUnit(ID);
    let rejected = false;
    try {
        await runEndpoint({
            unit,
            input: { body: { ...TASK_BODY, url: "ftp://example.com" } },
            mode: "replay",
        });
    } catch (error) {
        rejected = String(error).includes("INVALID_INPUT");
    }
    assert(rejected, "ftp url must be rejected");
});

Deno.test(`${ID} ending the session fails once: the run stays alive and retries before settling`, async () => {
    const { result, issued } = await replay("synthetic-task-end-retry", TASK);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.11017 });
    assertEquals(
        issued.filter((call) => call.startsWith("DELETE ")).length,
        2,
    );
});

Deno.test(`${ID} receipt read fails once: never settled on a guess, read again without ending the session twice`, async () => {
    const { result, issued } = await replay(
        "synthetic-task-receipt-retry",
        TASK,
    );
    assertEquals(result.httpStatus, 200);
    // the vendor claim, not the derived fold of a half-read receipt
    assertEquals(result.usage.credits, { default: 0.11017 });
    assertEquals(result.usage.evidence.browser_time, 12);
    // the confirmed end is kept: a later failed DELETE could otherwise
    // hold up a receipt that is readable
    assertEquals(
        issued.filter((call) => call.startsWith("DELETE ")).length,
        1,
    );
});

Deno.test(`${ID} receipt not final: a session that still reads "running" does not settle the run`, async () => {
    const { result, issued } = await replay(
        "synthetic-task-receipt-not-final",
        TASK,
    );
    assertEquals(result.httpStatus, 200);
    // the "0.00000" of the running session would have settled the
    // derived fold with no browser time
    assertEquals(result.usage.credits, { default: 0.11017 });
    assertEquals(result.usage.evidence.browser_time, 12);
    assertEquals(
        issued.filter((call) => call === `GET ${SESSION}`).length,
        2,
    );
});

Deno.test(`${ID} ending the session fails at the transport: the run stays alive and retries`, async () => {
    const { result } = await replay(
        "synthetic-task-end-throws",
        TASK,
        once((call) => call.startsWith("DELETE ")),
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.11017 });
});

Deno.test(`${ID} receipt read fails at the transport: the run stays alive and reads again`, async () => {
    const { result } = await replay(
        "synthetic-task-receipt-throws",
        TASK,
        once((call) => call === `GET ${SESSION}`),
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.11017 });
});

Deno.test(`${ID} stop: retries the session end until Anchor confirms it, then settles on the receipt`, async () => {
    const run = await engineFor("synthetic-task-stop-retry");
    const started = await run.loaded.start(TASK);
    assert(started.kind === "RUNNING");
    const stopped = await run.loaded.stop(TASK, started.state);
    assert(stopped.kind === "COMPLETED");
    assertEquals(stopped.usage.credits, { default: 0.11013 });
    run.assertConsumed();
    assertEquals(
        run.issued.filter((call) => call.startsWith("DELETE ")).length,
        2,
    );
});

Deno.test(`${ID} stop: a session end never confirmed is UNRESOLVED, not silently dropped`, async () => {
    const run = await engineFor(
        "synthetic-task-stop-unconfirmed",
        (call) => call.startsWith("DELETE "),
    );
    const started = await run.loaded.start(TASK);
    assert(started.kind === "RUNNING");
    const stopped = await run.loaded.stop(TASK, started.state);
    assert(stopped.kind === "UNRESOLVED");
    run.assertConsumed();
    assert(String(stopped.reason).includes("SESSION1"));
    assert(String(stopped.reason).includes("not confirmed ended"));
    assertEquals(
        run.issued.filter((call) => call.startsWith("DELETE ")).length,
        4,
    );
});

Deno.test(`${ID} stop: an ended session whose receipt stays unread is UNRESOLVED, not nothing owed`, async () => {
    const run = await engineFor(
        "synthetic-task-stop-receipt-unread",
        (call) => call === `GET ${SESSION}`,
    );
    const started = await run.loaded.start(TASK);
    assert(started.kind === "RUNNING");
    const stopped = await run.loaded.stop(TASK, started.state);
    assert(stopped.kind === "UNRESOLVED");
    assert(String(stopped.reason).includes("receipt was not read"));
    run.assertConsumed();
    // the end was confirmed once and is not sent again
    assertEquals(
        run.issued.filter((call) => call.startsWith("DELETE ")).length,
        1,
    );
    assertEquals(
        run.issued.filter((call) => call === `GET ${SESSION}`).length,
        4,
    );
    // the confirmed end is handed back for whoever reconciles: a second
    // stop only reads the receipt
    assertEquals(stopped.state.externalRunId, "WF1");
    assertEquals(stopped.state.data, { sessionId: "SESSION1", ended: true });
    const again = await run.loaded.stop(TASK, stopped.state);
    assert(again.kind === "UNRESOLVED");
    // the second stop issued nothing the chain does not hold either
    run.assertConsumed();
    assertEquals(
        run.issued.filter((call) => call.startsWith("DELETE ")).length,
        1,
    );
    assertEquals(
        run.issued.filter((call) => call === `GET ${SESSION}`).length,
        8,
    );
});

Deno.test(`${ID} stop: a receipt that still reads "running" or answers an error does not settle, the next read does`, async () => {
    const run = await engineFor("synthetic-task-stop-receipt-not-final");
    const started = await run.loaded.start(TASK);
    assert(started.kind === "RUNNING");
    const stopped = await run.loaded.stop(TASK, started.state);
    assert(stopped.kind === "COMPLETED");
    run.assertConsumed();
    // the "running" receipt reads credits_used "0.00000": settling on it
    // would bill nothing for a run Anchor charged
    assertEquals(stopped.usage.credits, { default: 0.11013 });
    assertEquals(
        (stopped.output as Record<string, unknown>).status,
        "STOPPED",
    );
    assertEquals(
        run.issued.filter((call) => call.startsWith("DELETE ")).length,
        1,
    );
    assertEquals(
        run.issued.filter((call) => call === `GET ${SESSION}`).length,
        3,
    );
});

Deno.test(`${ID} stop on a refused task whose browser was not ended yet: ends it and settles the refusal at zero`, async () => {
    let ends = 0;
    const run = await engineFor(
        "synthetic-task-submit-rejected",
        // the three attempts in start fail; the stop's attempt goes through
        (call) => call.startsWith("DELETE ") && ++ends <= 3,
    );
    const started = await run.loaded.start(TASK);
    assert(started.kind === "RUNNING");
    const stopped = await run.loaded.stop(TASK, started.state);
    assert(stopped.kind === "COMPLETED");
    run.assertConsumed();
    assertEquals(
        run.issued.filter((call) => call.startsWith("DELETE ")).length,
        4,
    );
    // no receipt is read: a refused task took no step, and the run
    // answers the refusal's status
    assertEquals(
        run.issued.filter((call) => call === `GET ${SESSION}`).length,
        0,
    );
    assertEquals(stopped.httpStatus, 400);
    assertEquals(stopped.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} stop after the workflow failed: reports FAILED, not a stop, and settles on the receipt`, async () => {
    const run = await engineFor(
        "synthetic-task-workflow-failed",
        once((call) => call.startsWith("DELETE ")),
    );
    const started = await run.loaded.start(TASK);
    assert(started.kind === "RUNNING");
    // the workflow reads FAILED and the session end fails: the run is
    // over and only waits to end its browser
    const polled = await run.loaded.poll(TASK, started.state);
    assert(polled.kind === "RUNNING");
    const stopped = await run.loaded.stop(TASK, polled.state);
    assert(stopped.kind === "COMPLETED");
    run.assertConsumed();
    assertEquals(stopped.usage.credits, { default: 0.2106 });
    const output = stopped.output as Record<string, unknown>;
    assertEquals(output.status, "FAILED");
    assertEquals(
        (output.result as Record<string, unknown>).result,
        "The task did not complete, so its browser was ended.",
    );
});

Deno.test(`${ID} stop after an unanswered submit: reports FAILED and settles on the receipt without ending the session again`, async () => {
    const run = await engineFor(
        "synthetic-task-submit-throws",
        (call) => call.includes("/perform-web-task?sessionId="),
    );
    const started = await run.loaded.start(TASK);
    assert(started.kind === "RUNNING");
    const stopped = await run.loaded.stop(TASK, started.state);
    assert(stopped.kind === "COMPLETED");
    run.assertConsumed();
    assertEquals(stopped.usage.credits, { default: 0.01003 });
    assertEquals(
        run.issued.filter((call) => call.startsWith("DELETE ")).length,
        1,
    );
    const output = stopped.output as Record<string, unknown>;
    assertEquals(output.status, "FAILED");
    assert(
        String((output.result as Record<string, unknown>).result).includes(
            "did not confirm the task submit",
        ),
    );
});

Deno.test(`${ID} stop after the workflow completed: reads the answer once more and the receipt, does not end the session again`, async () => {
    const run = await engineFor("synthetic-task-stop-after-end");
    const started = await run.loaded.start(TASK);
    assert(started.kind === "RUNNING");
    // the task completes, the session ends, the receipt read answers 503
    const polled = await run.loaded.poll(TASK, started.state);
    assert(polled.kind === "RUNNING");
    const stopped = await run.loaded.stop(TASK, polled.state);
    assert(stopped.kind === "COMPLETED");
    assertEquals(stopped.usage.credits, { default: 0.11017 });
    run.assertConsumed();
    assertEquals(
        run.issued.filter((call) => call.startsWith("DELETE ")).length,
        1,
    );
    // not reported as stopped: the workflow had completed, and the stop
    // hands back the agent's answer
    const output = stopped.output as Record<string, unknown>;
    assertEquals(output.status, "COMPLETED");
    assertEquals(
        (output.result as Record<string, unknown>).status,
        "success",
    );
});

Deno.test(`${ID} stop after the workflow completed, its answer unreadable: still COMPLETED and settled, and the result says so`, async () => {
    let statusReads = 0;
    const run = await engineFor(
        "synthetic-task-stop-answer-unread",
        // the stop's status read gets no answer
        (call) => call.endsWith("/WF1/status") && ++statusReads === 2,
    );
    const started = await run.loaded.start(TASK);
    assert(started.kind === "RUNNING");
    const polled = await run.loaded.poll(TASK, started.state);
    assert(polled.kind === "RUNNING");
    const stopped = await run.loaded.stop(TASK, polled.state);
    assert(stopped.kind === "COMPLETED");
    run.assertConsumed();
    assertEquals(stopped.usage.credits, { default: 0.11017 });
    const output = stopped.output as Record<string, unknown>;
    assertEquals(output.status, "COMPLETED");
    const answer = output.result as Record<string, unknown>;
    assertEquals(answer.status, "error");
    assert(
        String(answer.result).includes(
            "could not be read again before the run ended",
        ),
    );
});

Deno.test(`${ID} stop with a receipt the poll already read: settles on it without reading the session again`, async () => {
    const run = await engineFor("synthetic-task-completed-status-lost");
    const started = await run.loaded.start(TASK);
    assert(started.kind === "RUNNING");
    // the task completes, the session ends, the receipt read answers 503
    const first = await run.loaded.poll(TASK, started.state);
    assert(first.kind === "RUNNING");
    // the status read answers 401, and the receipt is read and kept
    const second = await run.loaded.poll(TASK, first.state);
    assert(second.kind === "RUNNING");
    const stopped = await run.loaded.stop(TASK, second.state);
    assert(stopped.kind === "COMPLETED");
    run.assertConsumed();
    assertEquals(stopped.usage.credits, { default: 0.11017 });
    // the receipt was read once, by the poll
    assertEquals(
        run.issued.filter((call) => call === `GET ${SESSION}`).length,
        2,
    );
    assertEquals(
        (stopped.output as Record<string, unknown>).status,
        "COMPLETED",
    );
});

Deno.test(`${ID} a completed run whose status is gone for good: waits twelve ticks for the answer, then settles on the receipt`, async () => {
    // the run state holds ids and billing signals, never the answer, so
    // only a status read can return it
    const { result, issued } = await replay(
        "synthetic-task-completed-status-gone",
        TASK,
    );
    // what Anchor charged is billed during polling, not left to a stop
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.11017 });
    assertEquals(
        issued.filter((call) => call.endsWith("/WF1/status")).length,
        13,
    );
    assertEquals(
        issued.filter((call) => call.startsWith("DELETE ")).length,
        1,
    );
    // the receipt is read on the tick after the failed read and kept: the
    // eleven ticks that only wait for the answer do not read it again
    assertEquals(issued.filter((call) => call === `GET ${SESSION}`).length, 2);
    assertEquals(issued[6], `GET ${SESSION}`);
    // the workflow completed: the answer is reported as unreadable, the
    // run is not reported as stopped or failed
    const output = result.output as Record<string, unknown>;
    assertEquals(output.status, "COMPLETED");
    const answer = output.result as Record<string, unknown>;
    assertEquals(answer.status, "error");
    assert(String(answer.result).includes("could not be read again"));
});

Deno.test(`${ID} a completed run whose end is late and whose status is gone: the twelve ticks count from the confirmed end`, async () => {
    let ends = 0;
    const { result, issued } = await replay(
        "synthetic-task-completed-end-late-status-gone",
        TASK,
        // the first three session ends get no answer
        (call) => call.startsWith("DELETE ") && ++ends <= 3,
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.11017 });
    assertEquals(
        issued.filter((call) => call.startsWith("DELETE ")).length,
        4,
    );
    // a tick that only retries the end reads no status, so it uses up
    // none of the wait for the answer: twelve status reads follow the end
    const ended = issued.lastIndexOf(`DELETE ${SESSION}`);
    assertEquals(
        issued.slice(0, ended).filter((call) => call.endsWith("/WF1/status"))
            .length,
        1,
    );
    assertEquals(
        issued.slice(ended).filter((call) => call.endsWith("/WF1/status"))
            .length,
        12,
    );
    assertEquals(
        (result.output as Record<string, unknown>).status,
        "COMPLETED",
    );
});

Deno.test(`${ID} input: an upper-case scheme is still a valid start page`, async () => {
    await assertInputAccepted({
        unit: await testSealedUnit(ID),
        input: { body: { ...TASK_BODY, url: "HTTPS://example.com" } },
        mode: "replay",
    });
});

Deno.test(`${ID} a completed run survives a later status error and still settles`, async () => {
    const { result } = await replay(
        "synthetic-task-completed-status-lost",
        TASK,
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.credits, { default: 0.11017 });
    // the agent's answer, not a failure made of the 401
    assertEquals(
        (result.output as Record<string, unknown>).status,
        "COMPLETED",
    );
});

Deno.test(`${ID} input: a url that is not well formed is refused, and the forms a browser opens pass`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const url of [
            "HTTPS:// bad host",
            "https://[",
            "https://exa[mple.com",
            "https://example.com:port/",
            "https://",
        ]
    ) {
        let rejected = false;
        try {
            await runEndpoint({
                unit,
                input: { body: { ...TASK_BODY, url } },
                mode: "replay",
            });
        } catch (error) {
            rejected = String(error).includes("INVALID_INPUT");
        }
        assert(rejected, `${url} must be rejected`);
    }
    for (
        const url of [
            "https://de.wikipedia.org/wiki/München",
            "http://[2001:db8::1]:8080/path?q=1#top",
            "https://user:secret@example.com/",
            "https://example.com?q=1",
        ]
    ) {
        await assertInputAccepted({
            unit,
            input: { body: { ...TASK_BODY, url } },
            mode: "replay",
        });
    }
});

Deno.test(`${ID} a failed session end is retried before the status is read, whether that read errors or is down`, async () => {
    for (
        const chain of [
            "synthetic-task-end-retried-under-status-error",
            "synthetic-task-end-retried-under-status-outage",
        ]
    ) {
        const { result, issued } = await replay(chain, TASK);
        assertEquals(result.httpStatus, 200, chain);
        assertEquals(result.usage.credits, { default: 0.11017 }, chain);
        // the tick after the failed end ends the browser first: a status
        // read that errors or hangs cannot hold the end up
        assertEquals(issued[3], `DELETE ${SESSION}`, chain);
        assertEquals(issued[4], `DELETE ${SESSION}`, chain);
        assert(issued[5].endsWith("/WF1/status"), chain);
    }
});

Deno.test({
    name: `${ID} live (gated on ANCHORBROWSER_API_KEY)`,
    ignore: liveSkip("anchorbrowser"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: TASK,
            mode: "live",
        });
        assertEquals(result.httpStatus, 200, JSON.stringify(result.output));
        // the amounts vary run by run: assert the pool settled on a claim
        assertEquals(typeof result.usage.credits.default, "number");
        const output = result.output as Record<string, unknown>;
        assertEquals(output.status, "COMPLETED");
        // the session's own step count is read and is what evidence counts
        assertEquals(typeof output.billed_steps, "number");
        assertEquals(result.usage.evidence.ai_step, output.billed_steps);
        assert(
            !JSON.stringify(result.output).includes("credits_used"),
            "receipt plucked",
        );
        assert(
            !/[0-9a-f]{8}-[0-9a-f]{4}-/.test(JSON.stringify(result.output)),
            "no session or workflow id in the output",
        );
    },
});

Deno.test({
    name: `${ID} live stop (gated on ANCHORBROWSER_API_KEY)`,
    ignore: liveSkip("anchorbrowser"),
    fn: async () => {
        const loaded = await loadEndpoint({
            unit: await testSealedUnit(ID),
            input: LONG_TASK,
            mode: "live",
        });
        const started = await loaded.start(LONG_TASK);
        assert(started.kind === "RUNNING", JSON.stringify(started));
        // let the agent take a step or two, as a run stopped by its host has
        await new Promise((done) => setTimeout(done, 15_000));
        const stopped = await loaded.stop(LONG_TASK, started.state);
        assert(stopped.kind === "COMPLETED", JSON.stringify(stopped));
        assertEquals(stopped.httpStatus, 200);
        assertEquals(
            (stopped.output as Record<string, unknown>).status,
            "STOPPED",
        );
        // the stop settled on the session's receipt instead of on nothing
        assertEquals(typeof stopped.usage.credits.default, "number");
        assertEquals(typeof stopped.usage.evidence.browser_time, "number");
        assert(
            !/[0-9a-f]{8}-[0-9a-f]{4}-/.test(JSON.stringify(stopped.output)),
            "no session or workflow id in the output",
        );
    },
});
