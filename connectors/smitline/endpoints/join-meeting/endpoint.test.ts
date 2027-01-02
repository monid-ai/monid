import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { type Json, type RunInput, RunKind, StopKind } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    estimateEndpoint,
    liveSkip,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

/** Chains are SYNTHETIC: a real meeting needs people in it. Their shapes are
 *  Smitline's own API's. Each states what it exercises. */
const ID = "smitline#join-meeting";
const HERE = fromFileUrl(new URL("./fixtures/", import.meta.url));
const fixture = (name: string) => loadFixture(`${HERE}${name}.json`);

const BODY = {
    to: "https://zoom.us/j/1234567890?pwd=abc",
    onBehalfOf: "Sam Lee",
    objective: "Join the launch review for Sam and note the new launch date.",
    maxMinutes: 30,
};
const INPUT: RunInput = { body: BODY };
const RUN = { runId: "test-run-1" };

type Fixture = Awaited<ReturnType<typeof fixture>>;

/** Every start first looks for a call an earlier try of the run placed. */
const LOOK: Fixture["calls"][number] = {
    req: {
        method: "GET",
        url: "{{request.origin}}/v1/calls?task=monid-test-run-1",
    },
    res: { status: 200, body: { calls: [] } },
};

/** Drives start and polls with a known run id, as a host does. */
const drive = async (chain: Fixture) => {
    const endpoint = await loadEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: chain,
    });
    let outcome = await endpoint.start(INPUT, RUN);
    let polls = 0;
    while (outcome.kind === RunKind.RUNNING) {
        outcome = await endpoint.poll(INPUT, outcome.state, RUN);
        polls++;
    }
    return { result: outcome, polls };
};

/** Nothing of the pooled account reaches a caller. */
const assertNothingInternal = (output: unknown) => {
    const text = JSON.stringify(output);
    for (
        const inside of [
            "call-",
            "app.smitline.com",
            "balance",
            "charge",
            "Micros",
            "monid-",
            "$0.40",
        ]
    ) {
        assert(!text.includes(inside), `${inside} in ${text}`);
    }
};

Deno.test(`${ID}: the run is the meeting; it waits for the charge and bills it`, async () => {
    const { result, polls } = await drive(
        await fixture("synthetic-meeting-charged"),
    );
    assertEquals(result.httpStatus, 200);
    // in the meeting, ended but not charged yet, charged
    assertEquals(polls, 3);
    // 630 s at $0.15 a minute: the fold and Smitline's charge agree exactly
    assertEquals(result.usage, {
        credits: { default: 1.575 },
        evidence: { SECOND: 630 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals(Object.keys(output).sort(), [
        "answeredAt",
        "createdAt",
        "endReason",
        "endedAt",
        "result",
        "status",
    ]);
    const report = output.result as Record<string, Json>;
    assertEquals(report.outcome, "achieved");
    assertEquals((report.transcript as Json[]).length, 2);
    assertNothingInternal(output);
});

Deno.test(`${ID}: a meeting nobody let it into is free, with the reason`, async () => {
    const { result } = await drive(await fixture("synthetic-never-let-in"));
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { SECOND: 0 } });
    const output = result.output as Record<string, Json>;
    assertEquals(output.status, "failed");
    assertEquals(
        (output.result as Record<string, Json>).reason,
        "Nobody let Smitline in from the waiting room.",
    );
    assertNothingInternal(output);
});

Deno.test(`${ID}: a charge that never settles bills the seconds in the meeting, after 24 more reads`, async () => {
    const chain = await fixture("synthetic-meeting-charged");
    const unsettled = chain.calls[3];
    const { result, polls } = await drive({
        ...chain,
        calls: [LOOK, chain.calls[1], ...Array(25).fill(unsettled)],
    });
    assertEquals(polls, 25);
    assertEquals(result.usage, {
        credits: { default: 1.575 },
        evidence: { SECOND: 630 },
    });
});

/** What start sends for a run, against a Smitline that has `calls` already. */
const startOf = async (runId: string, calls: Json[] = []) => {
    const sent: { method: string; url: URL; body?: Record<string, Json> }[] =
        [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "TEST_KEY" }),
            fetch: (target, init) => {
                assertEquals(
                    new Headers(init?.headers).get("authorization"),
                    "Bearer TEST_KEY",
                );
                const look = init?.method === "GET";
                sent.push({
                    method: init?.method ?? "GET",
                    url: new URL(
                        target instanceof Request ? target.url : target,
                    ),
                    ...(look ? {} : { body: JSON.parse(String(init?.body)) }),
                });
                return Promise.resolve(
                    Response.json(look ? { calls } : { id: "call-new" }, {
                        status: look ? 200 : 201,
                    }),
                );
            },
        }),
    });
    const endpoint = await engine.load(await testSealedUnit(ID));
    const outcome = await endpoint.start(INPUT, { runId });
    assert(outcome.kind === RunKind.RUNNING);
    return {
        sent,
        mark: sent[0].url.searchParams.get("task")!,
        callId: outcome.state.externalRunId,
    };
};

Deno.test(`${ID}: start sends the caller's brief, marked with the run`, async () => {
    const { sent, mark, callId } = await startOf("test-run-1");
    assertEquals(mark, "monid-test-run-1");
    assertEquals(sent.map(({ method, url }) => [method, url.pathname]), [
        ["GET", "/v1/calls"],
        ["POST", "/v1/calls"],
    ]);
    assertEquals(sent[1].body, {
        ...BODY,
        channel: "meeting",
        task: { id: mark },
    });
    assertEquals(callId, "call-new");
});

Deno.test(`${ID}: no two run ids share a mark, and every mark is one Smitline takes`, async () => {
    const ids = [
        crypto.randomUUID(),
        "run-1",
        "run_1",
        "RUN-1",
        "Run-1",
        "run 1",
        "z".repeat(58),
        "z".repeat(59),
        "z".repeat(59) + "a",
        "z".repeat(59) + "b",
        "\u4f1a\u8bae",
    ];
    const marks = [];
    for (const id of ids) {
        const { sent, mark } = await startOf(id);
        assert(/^[a-z0-9][a-z0-9-]{0,63}$/.test(mark), mark);
        assertEquals((sent[1].body!.task as { id: string }).id, mark);
        // the same run always gets the same mark
        assertEquals((await startOf(id)).mark, mark);
        marks.push(mark);
    }
    assertEquals(new Set(marks).size, ids.length);
});

Deno.test(`${ID}: a retried start takes up the call its first try placed, even one that is over, and no other`, async () => {
    const call = (id: string, task: string) => ({
        id,
        status: "completed",
        brief: { task: { id: task } },
    });
    const again = await startOf("test-run-1", [
        call("call-other", "monid-test-run-2"),
        call("call-first", "monid-test-run-1"),
    ]);
    assertEquals(again.callId, "call-first");
    assertEquals(again.sent.length, 1, "nothing was placed");
    const fresh = await startOf("test-run-1", [
        call("call-other", "monid-test-run-2"),
    ]);
    assertEquals(fresh.callId, "call-new");
});

Deno.test(`${ID}: when it cannot tell whether a call was placed, it places none`, async () => {
    const chain = await fixture("synthetic-meeting-charged");
    for (const status of [401, 422, 500]) {
        const { result } = await drive({
            ...chain,
            calls: [{ ...LOOK, res: { status, body: {} } }],
        });
        assertEquals(result.httpStatus, 503);
        assertEquals(result.providerHttpStatus, status);
        assertEquals(result.usage, { credits: {}, evidence: {} });
    }
});

Deno.test(`${ID}: what is about the pooled account answers 503, without its details`, async () => {
    const chain = await fixture("synthetic-account-refused");
    for (
        const [status, code] of [
            [401, "unauthorized"],
            [402, "insufficient_credit"],
            [403, "spending_cap_reached"],
            [409, "owner_capacity_exceeded"],
            [429, "too_many_active_calls"],
            [503, "deploying"],
        ] as const
    ) {
        const call = structuredClone(chain.calls[1]);
        call.res.status = status;
        (call.res.body as { error: { code: string } }).error.code = code;
        const { result } = await drive({ ...chain, calls: [LOOK, call] });
        assertEquals(result.httpStatus, 503, code);
        // theirs is stated only when it is not ours
        assertEquals(
            result.providerHttpStatus,
            status === 503 ? undefined : status,
            code,
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(result.output, {
            message: "Smitline cannot join a meeting right now. Please try " +
                "again in a few minutes.",
            error_code: "provider_unavailable",
        });
    }
});

Deno.test(`${ID}: a meeting another run is in is 409, without that run's call`, async () => {
    const { result } = await drive(await fixture("synthetic-already-there"));
    assertEquals(result.httpStatus, 409);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, Json>).error_code,
        "call_in_progress",
    );
    assertNothingInternal((result.output as Record<string, Json>).message);
});

Deno.test(`${ID}: a brief Smitline refuses comes back in its words`, async () => {
    const { result } = await drive(await fixture("synthetic-brief-refused"));
    assertEquals(result.httpStatus, 422);
    assertEquals(result.output, {
        message: "onBehalfOf must name a person or a business, not an AI.",
        error_code: "invalid_request",
    });
});

Deno.test(`${ID}: an answer without a call id is 502; an error without words still reads`, async () => {
    const chain = await fixture("synthetic-meeting-charged");
    const noId = structuredClone(chain.calls[1]);
    noId.res.body = {};
    const { result } = await drive({ ...chain, calls: [LOOK, noId] });
    assertEquals(result.httpStatus, 502);
    const wordless = structuredClone(chain.calls[1]);
    wordless.res = { ...wordless.res, status: 422, body: {} };
    const refused = await drive({ ...chain, calls: [LOOK, wordless] });
    assertEquals(refused.result.output, { message: "Smitline API error" });
});

Deno.test(`${ID}: a read that fails is no end of the meeting; a record that is gone is`, async () => {
    const chain = await fixture("synthetic-meeting-charged");
    for (const status of [401, 429, 502]) {
        const bad = structuredClone(chain.calls[2]);
        bad.res = { ...bad.res, status, body: {} };
        await assertRejects(
            () => drive({ ...chain, calls: [LOOK, chain.calls[1], bad] }),
            Error,
            "HTTP " + status,
        );
    }
    const gone = structuredClone(chain.calls[2]);
    gone.res = { ...gone.res, status: 404, body: {} };
    const { result } = await drive({
        ...chain,
        calls: [LOOK, chain.calls[1], gone],
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage.credits, {});
});

const stopped = async (chain: Fixture) => {
    const endpoint = await loadEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: chain,
    });
    const started = await endpoint.start(INPUT, RUN);
    assert(started.kind === RunKind.RUNNING);
    return await endpoint.stop(INPUT, started.state, RUN);
};

Deno.test(`${ID}: stopping makes it leave, and returns the report and the charge`, async () => {
    const result = await stopped(await fixture("synthetic-stopped"));
    assert(result.kind === RunKind.COMPLETED);
    assertEquals(result.usage, {
        credits: { default: 1.575 },
        evidence: { SECOND: 630 },
    });
    assertNothingInternal(result.output);
});

Deno.test(`${ID}: a stop that cannot leave, or sees no charge in time, is unresolved`, async () => {
    const chain = await fixture("synthetic-stopped");
    const refused = structuredClone(chain.calls[2]);
    refused.res = { ...refused.res, status: 503, body: {} };
    const failed = await stopped({
        ...chain,
        calls: [LOOK, chain.calls[1], refused],
    });
    assertEquals(failed.kind, StopKind.UNRESOLVED);
    const slow = await stopped({
        ...chain,
        calls: [
            LOOK,
            chain.calls[1],
            chain.calls[2],
            ...Array(18).fill(chain.calls[3]),
        ],
    });
    assertEquals(slow.kind, StopKind.UNRESOLVED);
});

Deno.test(`${ID}: the hold starts at a minute, grows with the meeting, and stops at maxMinutes`, async () => {
    const endpoint = await loadEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: await fixture("synthetic-meeting-charged"),
    });
    const seconds = async (elapsedMs?: number) =>
        (await endpoint.estimate(INPUT, elapsedMs)).evidence;
    assertEquals(await seconds(), { SECOND: 60 });
    assertEquals(await seconds(600_000), { SECOND: 600 });
    assertEquals(await seconds(3 * 60 * 60 * 1000), { SECOND: 1800 });
});

Deno.test(`${ID}: the schema gate`, async () => {
    const unit = await testSealedUnit(ID);
    const estimate = (body: Record<string, Json>) =>
        estimateEndpoint(unit, { body });
    for (
        const to of [
            "https://us05web.zoom.us/j/1234567890",
            "https://teams.microsoft.com/l/meetup-join/19%3ameeting",
            "https://teams.live.com/meet/9876543210",
            "https://meet.google.com/abc-defg-hij",
        ]
    ) {
        await estimate({ ...BODY, to });
    }
    const { maxMinutes: _cap, ...uncapped } = BODY;
    const { onBehalfOf: _who, ...nobody } = BODY;
    for (
        const bad of [
            uncapped,
            nobody,
            { ...BODY, maxMinutes: 0 },
            { ...BODY, maxMinutes: 241 },
            { ...BODY, to: "new" },
            { ...BODY, to: "+14155550123" },
            { ...BODY, to: "https://example.com/j/1" },
            { ...BODY, to: "https://zoom.us.example.com/j/1" },
            { ...BODY, to: "https://evilzoom.us/j/1" },
            { ...BODY, canDo: "anything" },
            { ...BODY, task: { id: "mine" } },
        ]
    ) {
        await assertRejects(
            () => estimate(bad as Record<string, Json>),
            Error,
            "INVALID_INPUT",
            JSON.stringify(bad),
        );
    }
});

/** Joins a real meeting: also needs SMITLINE_TEST_MEETING_URL, a meeting with
 *  someone in it to let Smitline AI in. It stays a minute at most. */
Deno.test({
    name: `${ID} live (gated on SMITLINE_API_KEY and a meeting link)`,
    ignore: liveSkip("smitline") ||
        !Deno.env.get("SMITLINE_TEST_MEETING_URL"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    ...BODY,
                    to: Deno.env.get("SMITLINE_TEST_MEETING_URL")!,
                    maxMinutes: 1,
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        assertNothingInternal(result.output);
        assertEquals(Object.keys(result.usage.evidence), ["SECOND"]);
    },
});
