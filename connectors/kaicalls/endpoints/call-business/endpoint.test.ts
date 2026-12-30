import {
    assert,
    assertAlmostEquals,
    assertEquals,
    assertRejects,
} from "@std/assert";
import { fromFileUrl } from "@std/path";
import { type Json, type RunInput, RunKind, StopKind } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "kaicalls#call-business";
const HERE = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    body: {
        to: "+15125550123",
        context: "Do you have 5/8 inch drywall in stock?",
    },
};

const replay = async (name: string, input: RunInput = INPUT) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await loadFixture(`${HERE}${name}.json`),
    });

const RECORDED = (context: string): RunInput => ({
    body: { to: "+15125550123", context, max_duration: 120 },
});

Deno.test(`${ID} answered: the recorded call comes back and 59 seconds bill`, async () => {
    const result = await replay(
        "answered",
        RECORDED("Ask what time they close today."),
    );
    assertEquals(result.httpStatus, 200);
    // an allowlist: no workspace, agent or recording address
    assertEquals(result.output, {
        call_id: "call-1",
        status: "ended",
        summary:
            "Kai called North Forge Supply, East Counter, to ask for their closing time today, Wednesday, December 30th. Dana from North Forge Supply said she didn't have the closing time and would have someone confirm it and call Kai back at the number Kai was calling from. The call ended with North Forge Supply needing to call Kai back with the requested information, but no specific follow-up time was given.",
        ended_reason: "assistant-ended-call",
        duration: 59,
    });
    assertEquals(result.usage.evidence, { SECOND: 59 });
    // $0.22 a minute x 59 seconds
    assertAlmostEquals(result.usage.credits.default, 0.21633, 1e-4);
});

Deno.test(`${ID} no-answer: completes with no answer and no charge`, async () => {
    const result = await replay("synthetic-no-answer");
    assertEquals(result.httpStatus, 200);
    assertEquals((result.output as Record<string, Json>).summary, null);
    assertEquals(result.usage.credits, {});
});

Deno.test(`${ID} no-summary: a connected call settles once the grace runs out`, async () => {
    const result = await replay("synthetic-no-summary");
    assertEquals((result.output as Record<string, Json>).summary, null);
    assertEquals(result.usage.evidence, { SECOND: 61 });
});

Deno.test(`${ID} in-progress: the same key is sent again, one call bills`, async () => {
    const result = await replay("synthetic-in-progress");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.evidence, { SECOND: 30 });
});

Deno.test(`${ID} errors: relayed as data, free, without the operator's links`, async () => {
    const cases: [string, number, Json][] = [
        ["outside-hours", 409, {
            code: "blocked",
            message:
                "The business is closed or outside calling hours. No call was placed.",
            blocked_by: "tcpa",
            next_allowed_time: "2026-12-31T14:00:00.000Z",
        }],
        ["operator-billing", 402, {
            code: "provider_unavailable",
            message:
                "KaiCalls cannot place calls right now. No call was placed.",
        }],
        ["daily-cap", 409, {
            code: "blocked",
            message:
                "That number cannot take another call yet. No call was placed.",
            blocked_by: "errand_daily_cap",
            next_allowed_time: "2026-12-31T14:15:00.000Z",
        }],
        ["account-limit", 409, {
            code: "provider_unavailable",
            message:
                "KaiCalls cannot place calls right now. No call was placed.",
        }],
        ["two-agents", 502, {
            code: "agent_setup",
            message:
                "The KaiCalls key must have exactly one agent. No call was placed.",
        }],
        ["bad-key", 401, {
            code: "unauthorized",
            message: "KaiCalls could not complete this request.",
        }],
        ["call-gone", 404, {
            code: "not_found",
            message: "KaiCalls could not complete this request.",
        }],
    ];
    for (const [name, status, output] of cases) {
        const result = await replay(`synthetic-${name}`);
        assertEquals(result.httpStatus, status, name);
        assertEquals(result.isProviderError, true, name);
        assertEquals(result.output, output, name);
        assertEquals(result.usage.credits, {}, name);
    }
});

for (const name of ["reads-failing", "no-call-id", "outcome-unknown"]) {
    Deno.test(`${ID} ${name}: throws, since a call may be live`, async () => {
        await assertRejects(() => replay(`synthetic-${name}`));
    });
}

Deno.test(`${ID} context: template braces never reach the call`, async () => {
    const result = await replay(
        "answered",
        RECORDED("Ask what time {{they}} close today."),
    );
    assertEquals(result.httpStatus, 200);
});

for (
    const [name, kind] of [
        ["stop-ended", RunKind.COMPLETED],
        ["stop-live", StopKind.UNRESOLVED],
    ] as const
) {
    Deno.test(`${ID} ${name}: ${kind}`, async () => {
        const loaded = await loadEndpoint({
            unit: await testSealedUnit(ID),
            input: INPUT,
            mode: "replay",
            fixture: await loadFixture(`${HERE}synthetic-${name}.json`),
        });
        // the default the engine fills in on a full run
        const input = { body: { ...INPUT.body as object, max_duration: 600 } };
        const run = { runId: "test-run-1" };
        const started = await loaded.start(input, run);
        assert(started.kind === RunKind.RUNNING);
        const stopped = await loaded.stop(input, started.state, run);
        assertEquals(stopped.kind, kind);
        if (stopped.kind === RunKind.COMPLETED) {
            assertEquals(stopped.usage.evidence, { SECOND: 42 });
        }
    });
}

Deno.test(`${ID} input: only +1 numbers, known fields and sane caps`, async () => {
    const question = "Are you open today?";
    const bodies: Json[] = [
        { to: "+442071234567", context: question },
        { to: "512-555-0123", context: question },
        { to: "+15125550123", context: question, max_duration: 7200 },
        { to: "+15125550123", context: question, agent_id: "agent-2" },
        { to: "+15125550123" },
    ];
    for (const body of bodies) {
        await assertRejects(() => replay("synthetic-no-answer", { body }));
    }
});

Deno.test(`${ID} estimate: one minute at admission`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), INPUT);
    assertEquals(usage.evidence, { SECOND: 60 });
    assertAlmostEquals(usage.credits.default, 0.22, 1e-9);
});

/** Places a REAL call, so it also needs the number to ring. */
const LIVE_TO = Deno.env.get("KAICALLS_LIVE_TEST_NUMBER");
Deno.test({
    name: `${ID} live`,
    ignore: LIVE_TO === undefined || await liveSkip(ID),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    to: LIVE_TO!,
                    context: "Ask what time they close today.",
                    max_duration: 180,
                },
            },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
    },
});
