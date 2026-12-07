import {
    assert,
    assertAlmostEquals,
    assertEquals,
    assertRejects,
} from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    replayFetch,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "anchorbrowser#tools/perform-web-task";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

const TASK_BODY = {
    url: "https://example.com",
    prompt: "Return the main heading of this page.",
    max_steps: 5,
};
const TASK: RunInput = { body: TASK_BODY };

/**
 * Replay a chain and record every call the lifecycle actually issues. The
 * shared replay transport fails on an UNEXPECTED call but not on a call left
 * unmade, and the whole point of this lifecycle is the session DELETE at the
 * end, so `replay` asserts the chain was consumed in full. `failOn` makes the
 * transport throw for a call (a connection reset) without consuming the
 * chain; it is asked once per call, so it may count.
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
    const counts = { failed: 0 };
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (target, init) => {
                const call = `${init?.method ?? "GET"} ${String(target)}`;
                issued.push(call);
                if (failOn?.(call)) {
                    counts.failed++;
                    return Promise.reject(new TypeError("connection reset"));
                }
                return served(target, init);
            },
        }),
        sleep: () => Promise.resolve(),
    }).load(unit);
    const consumed = () => issued.length - counts.failed;
    return { loaded, fixture, issued, consumed };
}

async function replay(
    name: string,
    input: RunInput,
    failOn?: (call: string) => boolean,
    issued: string[] = [],
) {
    const run = await engineFor(name, failOn, issued);
    const result = await run.loaded.run(input);
    assertEquals(
        run.consumed(),
        run.fixture.calls.length,
        `every recorded call must be made, got: ${issued.join(", ")}`,
    );
    return { result, issued };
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

Deno.test(`${ID} succeeded (recorded 2026-12-07): ends its browser, settles on the session's own credits_used`, async () => {
    const { result, issued } = await replay("task-succeeded", {
        body: {
            ...TASK_BODY,
            output_schema: {
                type: "object",
                properties: { heading: { type: "string" } },
                required: ["heading"],
            },
        },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // the session was ended BEFORE its cost was read
    assertEquals(issued.slice(-2), [
        "DELETE https://api.anchorbrowser.io/v1/sessions/SESSION1",
        "GET https://api.anchorbrowser.io/v1/sessions/SESSION1",
    ]);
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
    assert(Math.abs(derived - 0.11019) < 0.0001, "within rounding");

    const output = result.output as Record<string, unknown>;
    assertEquals(output.status, "COMPLETED");
    assertEquals(output.browser_seconds, 13);
    const answer = output.result as Record<string, unknown>;
    assertEquals(answer.status, "success");
    assertEquals(answer.result, '{"heading": "Example Domain"}');
    // the receipt is plucked, and nothing that reaches the session is handed
    // to the caller
    const text = JSON.stringify(output);
    for (const leak of ["credits_used", "SESSION1", "sessionId", "cdp_url"]) {
        assert(!text.includes(leak), `output must not carry ${leak}`);
    }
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

Deno.test(`${ID} workflow failed: the browser is still ended, the run settles at zero`, async () => {
    const { result, issued } = await replay(
        "synthetic-task-workflow-failed",
        TASK,
    );
    assertEquals(result.httpStatus, 500);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, unknown>).message,
        "Maximum number of steps exceeded",
    );
    assert(issued.some((call) => call.startsWith("DELETE ")));
});

Deno.test(`${ID} browser limit: no browser was created, nothing else is called`, async () => {
    const { result, issued } = await replay(
        "synthetic-task-browser-limit",
        TASK,
    );
    assertEquals(issued.length, 1);
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, unknown>).message,
        "Project ID exceeded browser quota",
    );
});

Deno.test(`${ID} submit rejected: the browser it created is ended before the error returns`, async () => {
    const { result, issued } = await replay(
        "synthetic-task-submit-rejected",
        TASK,
    );
    assertEquals(result.httpStatus, 400);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        issued.at(-1),
        "DELETE https://api.anchorbrowser.io/v1/sessions/SESSION1",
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

Deno.test(`${ID} input: max_steps is required and capped at 120`, async () => {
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
});

Deno.test(`${ID} input: fields that would break tenancy or pricing are refused, not forwarded`, async () => {
    const unit = await testSealedUnit(ID);
    const extras: Record<string, Json> = {
        model: "gpt-5.6-sol",
        agent: "anthropic-cua",
        provider: "openai",
        human_intervention: true,
        sessionId: "someone-elses-session",
    };
    for (const [field, value] of Object.entries(extras)) {
        let rejected = false;
        try {
            await runEndpoint({
                unit,
                input: { body: { ...TASK_BODY, [field]: value } },
                mode: "replay",
            });
        } catch (error) {
            rejected = String(error).includes("INVALID_INPUT");
        }
        assert(rejected, `${field} must be rejected`);
    }
    // the plain task is the passing near-twin
    await assertInputAccepted({ unit, input: TASK, mode: "replay" });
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

Deno.test(`${ID} receipt read fails once: never settled on a guess, read again`, async () => {
    const { result } = await replay("synthetic-task-receipt-retry", TASK);
    assertEquals(result.httpStatus, 200);
    // the vendor claim, not the derived fold of a half-read receipt
    assertEquals(result.usage.credits, { default: 0.11017 });
    assertEquals(result.usage.evidence.browser_time, 12);
});

Deno.test(`${ID} submit fails at the transport: the session is ended before the error propagates`, async () => {
    const issued: string[] = [];
    await assertRejects(() =>
        replay(
            "synthetic-task-submit-throws",
            TASK,
            (call) => call.includes("/perform-web-task?sessionId="),
            issued,
        )
    );
    assertEquals(issued, [
        "POST https://api.anchorbrowser.io/v1/sessions",
        "POST https://api.anchorbrowser.io/v1/tools/perform-web-task?sessionId=SESSION1",
        "DELETE https://api.anchorbrowser.io/v1/sessions/SESSION1",
    ]);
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
        once((call) =>
            call === "GET https://api.anchorbrowser.io/v1/sessions/SESSION1"
        ),
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.11017 });
});

Deno.test(`${ID} stop: retries the session end until Anchor confirms it`, async () => {
    const run = await engineFor("synthetic-task-stop-retry");
    const started = await run.loaded.start(TASK);
    assert(started.kind === "RUNNING");
    const stopped = await run.loaded.stop(TASK, started.state);
    assertEquals(stopped.kind, "STOPPED_UNSETTLED");
    assertEquals(run.consumed(), run.fixture.calls.length);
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
    assertEquals(stopped.kind, "UNRESOLVED");
    assert(
        stopped.kind === "UNRESOLVED" &&
            String(stopped.reason).includes("SESSION1"),
    );
    assertEquals(
        run.issued.filter((call) => call.startsWith("DELETE ")).length,
        3,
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
});

Deno.test(`${ID} input: a url with whitespace in the host is refused`, async () => {
    let rejected = false;
    try {
        await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { ...TASK_BODY, url: "HTTPS:// bad host" } },
            mode: "replay",
        });
    } catch (error) {
        rejected = String(error).includes("INVALID_INPUT");
    }
    assert(rejected, "malformed url must be rejected");
});

Deno.test(`${ID} a failed session end is retried even while the status read errors`, async () => {
    const { result, issued } = await replay(
        "synthetic-task-end-retried-under-status-error",
        TASK,
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.11017 });
    // the 401 tick still ended the browser instead of only waiting
    assertEquals(
        issued[5],
        "DELETE https://api.anchorbrowser.io/v1/sessions/SESSION1",
    );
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
        const claimed = result.usage.credits.default;
        assert(claimed !== undefined && claimed > 0, "session cost settled");
        assert(
            !JSON.stringify(result.output).includes("credits_used"),
            "receipt plucked",
        );
    },
});
