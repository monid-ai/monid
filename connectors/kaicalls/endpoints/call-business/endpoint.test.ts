import {
    assert,
    assertAlmostEquals,
    assertEquals,
    assertMatch,
    assertNotEquals,
    assertRejects,
    assertStringIncludes,
} from "@std/assert";
import { fromFileUrl } from "@std/path";
import { type Json, type RunInput, RunKind, StopKind } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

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

const AGENTS: [number, Json] = [200, { agents: [{ id: "agent-1" }] }];
const PLACED: [number, Json] = [201, { id: "call-1", status: "queued" }];

/** Serves `replies` in order and keeps what was sent: replay compares neither
 *  request bodies nor headers. Every reply must be used. */
const scripted = async (
    replies: [number, Json][],
    input: RunInput = INPUT,
) => {
    const sent: { headers: Headers; body: Json }[] = [];
    const left = [...replies];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_url, init) => {
                const reply = left.shift();
                if (reply === undefined) {
                    return Promise.reject(new Error("no reply left"));
                }
                sent.push({
                    headers: new Headers(init?.headers),
                    body: init?.body ? JSON.parse(String(init.body)) : null,
                });
                return Promise.resolve(Response.json(reply[1], {
                    status: reply[0],
                }));
            },
        }),
        sleep: () => Promise.resolve(),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    const result = await loaded.run(input);
    assertEquals(left.length, 0);
    return { result, sent };
};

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
        ["start-failed", 500, {
            code: "call_failed",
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

for (
    const [name, message] of [
        ["reads-failing", "reads keep failing"],
        ["call-gone", "reads keep failing"],
        ["no-call-id", "did not return a call id"],
        ["outcome-unknown", "could not confirm"],
        ["start-gateway-error", "did not say whether the call was placed"],
        ["start-refused-after-gateway-error", "could not confirm"],
    ]
) {
    Deno.test(`${ID} ${name}: throws, since a call may be live`, async () => {
        await assertRejects(
            () => replay(`synthetic-${name}`),
            Error,
            message,
        );
    });
}

for (const name of ["read-recovers", "start-recovers"]) {
    Deno.test(`${ID} ${name}: the call still bills`, async () => {
        const result = await replay(`synthetic-${name}`);
        assertEquals(result.httpStatus, 200);
        assertEquals(result.usage.evidence, { SECOND: 30 });
    });
}

Deno.test(`${ID} wire: one key per run, the fixed flags, and no braces`, async () => {
    const { result, sent } = await scripted([
        AGENTS,
        [409, { error: { code: "in_progress" }, intent_id: "intent-1" }],
        PLACED,
        [200, { id: "call-1", status: "ended", duration: 30, summary: "Yes." }],
    ], {
        body: { to: "+15125550123", context: "Ask if {{they}} open {today}." },
    });
    assertEquals(result.usage.evidence, { SECOND: 30 });
    const key = (request: { headers: Headers }) =>
        request.headers.get("idempotency-key") ?? "";
    assertMatch(key(sent[1]), /^monid:.+/);
    assertEquals(key(sent[2]), key(sent[1]));
    const other = await scripted([
        AGENTS,
        PLACED,
        [200, { id: "call-1", status: "ended", duration: 0 }],
    ]);
    assertNotEquals(key(other.sent[1]), key(sent[1]));
    for (const request of sent.slice(1, 3)) {
        assertEquals(request.body, {
            to: "+15125550123",
            context: "Ask if they open today.",
            max_duration: 600,
            agent_id: "agent-1",
            business_line_only: true,
            schedule_outside_hours: false,
        });
    }
});

Deno.test(`${ID} billing: what is free and what is not`, async () => {
    const cases: [string, number, string | null, number][] = [
        ["ended", 4, "customer-ended-call", 0],
        ["ended", 5, "customer-ended-call", 5],
        ["completed", 42.2, "assistant-ended-call", 43],
        ["ended", 20, "voicemail", 20],
        ["ended", 20, null, 20],
        ["ended", 20, "customer-did-not-answer", 0],
        ["ended", 20, "customer-busy", 0],
        ["failed", 20, "call.in-progress.error-sip-failed-to-connect", 0],
        ["failed", 20, "call.start.error-get-transport", 0],
    ];
    for (const [status, duration, ended_reason, seconds] of cases) {
        const { result } = await scripted([AGENTS, PLACED, [200, {
            id: "call-1",
            status,
            duration,
            ended_reason,
            summary: "Kai called.",
        }]]);
        assertEquals(
            result.usage.evidence?.SECOND ?? 0,
            seconds,
            `${status} ${duration} ${ended_reason}`,
        );
    }
});

Deno.test(`${ID} refusals: each reason is worded here, never by the vendor`, async () => {
    const cases = {
        business_closed: "closed or outside calling hours",
        line_type_mobile: "cell phone",
        line_type_unverified: "could not confirm",
        invalid_number: "not a working phone number",
        dnc: "does not call that number",
        consent: "does not call that number",
    };
    for (const [blockedBy, words] of Object.entries(cases)) {
        const { result } = await scripted([AGENTS, [409, {
            error: { code: "blocked", message: "vendor text" },
            blockedBy,
        }]]);
        const output = result.output as Record<string, string>;
        assertEquals(output.blocked_by, blockedBy);
        assertStringIncludes(output.message, words);
        assertStringIncludes(output.message, "No call was placed.");
        assertEquals(result.usage.credits, {});
    }
});

Deno.test(`${ID} reads: a live call outlasts eleven refused reads`, async () => {
    for (const status of [401, 404, 429, 500]) {
        const refused: [number, Json][] = Array(11).fill([status, {
            error: { code: "x" },
        }]);
        const { result } = await scripted([
            AGENTS,
            PLACED,
            ...refused,
            [200, { id: "call-1", status: "in-progress" }],
            ...refused,
            [200, {
                id: "call-1",
                status: "ended",
                duration: 61,
                summary: "Yes.",
            }],
        ]);
        assertEquals(result.usage.evidence, { SECOND: 61 }, String(status));
    }
});

for (
    const [name, kind] of [
        ["stop-ended", RunKind.COMPLETED],
        ["stop-completed", RunKind.COMPLETED],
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
    const unit = await testSealedUnit(ID);
    const context = "Are you open today?";
    const to = "+15125550123";
    const refused: Json[] = [
        { to: "+442071234567", context },
        { to: "512-555-0123", context },
        { to, context, max_duration: 59 },
        { to, context, max_duration: 1801 },
        { to, context, agent_id: "agent-2" },
        { to, context: "" },
        { to },
    ];
    for (const body of refused) {
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    for (const max_duration of [60, 1800]) {
        await assertInputAccepted({
            unit,
            input: { body: { to, context, max_duration } },
            mode: "replay",
        });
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
    ignore: LIVE_TO === undefined || liveSkip("kaicalls"),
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
