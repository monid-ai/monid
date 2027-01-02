import {
    assert,
    assertAlmostEquals,
    assertEquals,
    assertRejects,
} from "@std/assert";
import { fromFileUrl } from "@std/path";
import { type Json, RunKind, StopKind } from "@shared/core";
import {
    estimateEndpoint,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "lumisreach#v1/quick/ai-calls";
const fixture = (name: string) =>
    loadFixture(
        fromFileUrl(new URL(`./fixtures/${name}.json`, import.meta.url)),
    );
const BODY = {
    to_numbers: ["+14155550123"],
    goal: "Confirm the 3pm Thursday appointment at Northside Dental.",
};
const replay = async (name: string) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: BODY },
        mode: "replay",
        fixture: await fixture(name),
    });

Deno.test("lumisreach answered call (synthetic): waits for the summary, bills the placement and 90 s", async () => {
    const result = await replay("synthetic-answered");
    assertEquals(result.httpStatus, 200);
    assertAlmostEquals(result.usage.credits.default, 0.5, 1e-9);
    assertEquals(result.usage.evidence, { placed_call: 1, talk_time: 90 });
    const output = result.output as Record<string, Json>;
    assertEquals(output.status, "completed");
    assertEquals(output.goal_achieved, true);
    assertEquals(
        output.summary,
        "The person confirmed the 3pm Thursday appointment.",
    );
    assertEquals((output.transcript as Json[]).length, 2);
    // the shared workspace's ids, number and config never reach the caller
    for (const hidden of ["id", "from_number", "config", "last_call_id"]) {
        assert(!(hidden in output), hidden);
    }
});

Deno.test("lumisreach unanswered call (synthetic): the placement fee only", async () => {
    const result = await replay("synthetic-no-answer");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.2 });
    assertEquals((result.output as Record<string, Json>).status, "no_answer");
});

Deno.test("lumisreach opted-out person (synthetic): never dialed, 409 over 200, zero usage", async () => {
    const result = await replay("synthetic-opted-out");
    assertEquals(result.httpStatus, 409);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("lumisreach refusals: blocked destination (synthetic) and bad key (recorded) are free", async () => {
    for (
        const [name, status] of [
            ["synthetic-start-rejected", 403],
            ["provider-error", 401],
        ] as const
    ) {
        const result = await replay(name);
        assertEquals(result.httpStatus, status);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
    }
});

Deno.test("lumisreach input: one +1 number, and no way to loosen the guard rails", async () => {
    const unit = await testSealedUnit(ID);
    const rejected: Json[] = [
        { ...BODY, to_numbers: ["Dana"] },
        { ...BODY, to_numbers: ["+442071838750"] },
        { ...BODY, to_numbers: ["+14155550123", "+14155550124"] },
        { ...BODY, goal: "short" },
        { ...BODY, max_call_duration_seconds: 601 },
        { ...BODY, retry_attempts: 5 },
        { ...BODY, record: true },
        { ...BODY, voicemail_enabled: true },
        { ...BODY, from_number: "+14155550100" },
        { ...BODY, contact_name: "Dana" },
    ];
    for (const body of rejected) {
        await assertRejects(
            async () =>
                await runEndpoint({
                    unit,
                    input: { body },
                    mode: "replay",
                    fixture: await fixture("synthetic-answered"),
                }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
});

Deno.test("lumisreach estimate: the hold covers the caller's hard stop", async () => {
    const unit = await testSealedUnit(ID);
    const estimate = await estimateEndpoint(unit, {
        body: { ...BODY, max_call_duration_seconds: 60 },
    });
    assertAlmostEquals(estimate.credits.default, 0.4, 1e-9);
});

Deno.test("lumisreach stop (synthetic): cancels the dial and leaves the bill to the host", async () => {
    const input = { body: BODY };
    const run = { runId: "test-run-1" };
    for (
        const [status, reason] of [[200, "canceled"], [
            500,
            "HTTP 500",
        ]] as const
    ) {
        const accepted = await fixture("synthetic-no-answer");
        const start = accepted.calls[0];
        const loaded = await loadEndpoint({
            unit: await testSealedUnit(ID),
            input,
            mode: "replay",
            fixture: {
                name: "synthetic-stop",
                description: "SYNTHETIC: a cancel answered " + status,
                calls: [start, {
                    req: {
                        method: "POST",
                        url: "https://api.lumisreach.com/api/v1/quick/actions/0198a000-0000-7000-8000-000000000001/cancel",
                    },
                    res: { status, body: {} },
                }],
            },
        });
        const started = await loaded.start(input, run);
        assert(started.kind === RunKind.RUNNING);
        const stopped = await loaded.stop(input, started.state, run);
        assert(stopped.kind === StopKind.UNRESOLVED);
        assert(stopped.reason?.includes(reason), stopped.reason);
    }
});

Deno.test("lumisreach start without an action id (synthetic) is a 502, never a silent run", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: BODY },
        mode: "replay",
        fixture: {
            name: "synthetic-missing-id",
            description: "SYNTHETIC: accepted without an id",
            calls: [{
                req: {
                    method: "POST",
                    url: "https://api.lumisreach.com/api/v1/quick/ai-calls",
                },
                res: { status: 202, body: { data: { status: "running" } } },
            }],
        },
    });
    assertEquals(result.httpStatus, 502);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});
