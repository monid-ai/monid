import { assert, assertAlmostEquals, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    replayFetch,
    runEndpoint,
    testBundle,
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
 * end, so each test asserts the chain was consumed in full.
 */
async function replay(name: string, input: RunInput) {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}${name}.json`);
    const url = unit.doc.request.url;
    const served = replayFetch(fixture, {
        "request.url": url,
        "request.origin": new URL(url).origin,
    });
    const issued: string[] = [];
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (target, init) => {
                issued.push(`${init?.method ?? "GET"} ${String(target)}`);
                return served(target, init);
            },
        }),
        sleep: () => Promise.resolve(),
    }).load(unit);
    const result = await loaded.run(input);
    assertEquals(
        issued.length,
        fixture.calls.length,
        `every recorded call must be made, got: ${issued.join(", ")}`,
    );
    return { result, issued };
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

Deno.test(`${ID} input: the fields that would break tenancy or pricing are not exposed`, async () => {
    const bundle = await testBundle();
    const schema = JSON.stringify(bundle.endpoints[ID].input);
    for (const field of ["max_steps", "output_schema", "secret_values"]) {
        assert(schema.includes(field), `${field} must be an input`);
    }
    for (
        const field of [
            "human_intervention",
            '"agent"',
            '"provider"',
            '"model"',
            "sessionId",
        ]
    ) {
        assert(!schema.includes(field), `${field} must not be an input`);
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
        const claimed = result.usage.credits.default;
        assert(claimed !== undefined && claimed > 0, "session cost settled");
        assert(
            !JSON.stringify(result.output).includes("credits_used"),
            "receipt plucked",
        );
    },
});
