import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const ID = "leewou#creators/audience-overlap";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    "body": {
        "platform": "instagram",
        "usernames": ["liquiddeath", "redbull"],
    },
};

const replay = async (name: string, input: RunInput = INPUT) => {
    const fixture = await loadFixture(`${fixturesDir}${name}.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture,
    });
    return { fixture, result };
};

/** The job body the last call answered, without Leewou's receipt. */
const lastBody = (fixture: { calls: { res: { body: Json } }[] }) =>
    fixture.calls[fixture.calls.length - 1].res.body as Record<string, Json>;

Deno.test(`${ID} happy: 202, one poll, completed: 80 credits (40 per creator compared)`, async () => {
    const { fixture, result } = await replay("happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 80 },
        evidence: { CREDIT: 80 },
    });
    // the job relays whole, its receipt lifted out
    const { credits_charged, ...job } = lastBody(fixture);
    assertEquals(credits_charged, 80);
    assertEquals(result.output, job);
});

Deno.test(`${ID} reused: a finished identical job is reused: X-Reused-Job, credits_charged 0, settles zero`, async () => {
    const { fixture, result } = await replay("reused");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // a zero receipt is EVIDENCE: it settles zero, not the ceiling
    assertEquals(result.usage, { credits: {}, evidence: { CREDIT: 0 } });
    const { credits_charged, ...job } = lastBody(fixture);
    assertEquals(credits_charged, 0);
    assertEquals(result.output, job);
});

Deno.test(`${ID} synthetic-reused-running: a reused job still running settles zero, not the job's own 80`, async () => {
    const { fixture, result } = await replay("synthetic-reused-running");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // GET /v1/jobs/{id} states the charge of the request that started the
    // job; the submit said this request reused it, for free
    assertEquals(lastBody(fixture).credits_charged, 80);
    assertEquals(result.usage, { credits: {}, evidence: { CREDIT: 0 } });
});

Deno.test(`${ID} synthetic-reused-completed-charged: a reused finished job settles zero even if its body states a charge`, async () => {
    const { fixture, result } = await replay(
        "synthetic-reused-completed-charged",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(lastBody(fixture).credits_charged, 80);
    assertEquals(result.usage, { credits: {}, evidence: { CREDIT: 0 } });
});

Deno.test(`${ID} synthetic-submit-in-progress: a 409 for a key still running keeps the run open; the poll re-sends under the same key, recovers the job and settles its 80`, async () => {
    const { fixture, result } = await replay("synthetic-submit-in-progress");
    // 409, then the same POST again, then the job read
    assertEquals(
        fixture.calls.map((call) => `${call.req.method} ${call.res.status}`),
        ["POST 409", "POST 202", "GET 200"],
    );
    assertEquals(fixture.calls[0].res.headers?.["retry-after"], "2");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 80 },
        evidence: { CREDIT: 80 },
    });
});

Deno.test(`${ID} synthetic-submit-replayed-reused: a re-sent submit replayed with X-Reused-Job settles zero, not the job's own 80`, async () => {
    const { fixture, result } = await replay(
        "synthetic-submit-replayed-reused",
    );
    assertEquals(
        fixture.calls.map((call) => `${call.req.method} ${call.res.status}`),
        ["POST 409", "POST 202", "GET 200"],
    );
    // the replayed answer still says the job was reused
    assertEquals(fixture.calls[1].res.headers?.["x-reused-job"], "true");
    assertEquals(lastBody(fixture).credits_charged, 80);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { CREDIT: 0 } });
});

Deno.test(`${ID} synthetic-submit-stuck: a key still running after 10 re-sends settles the 409 as data, zero usage`, async () => {
    const { fixture, result } = await replay("synthetic-submit-stuck");
    assertEquals(result.httpStatus, 409);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals((result.output as { code: string }).code, "conflict");
    // exactly 11 sends (the submit, then 10 re-sends): with one fewer
    // recorded answer the last send is lost in transit, and a lost call at
    // the cap ends the run (no answer to settle as data)
    assertEquals(fixture.calls.length, 11);
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: INPUT,
                mode: "replay",
                fixture: { ...fixture, calls: fixture.calls.slice(0, 10) },
            }),
        Error,
        "leewou job submit never answered",
    );
});

Deno.test(`${ID} synthetic-submit-in-progress, no Retry-After: a 409 that omits the header is re-sent all the same, and the job it started settles its 80`, async () => {
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-submit-in-progress.json`,
    );
    const [first, ...rest] = fixture.calls;
    const { "retry-after": _dropped, ...headers } = first.res.headers ?? {};
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: {
            ...fixture,
            calls: [{ ...first, res: { ...first.res, headers } }, ...rest],
        },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 80 },
        evidence: { CREDIT: 80 },
    });
});

Deno.test(`${ID} synthetic-key-conflict: a 409 for a key used with another body can't be told from one still running, so it is re-sent too; still 409 at the cap, it settles as data with zero usage`, async () => {
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-key-conflict.json`,
    );
    assertEquals(fixture.calls.length, 1);
    assertEquals(fixture.calls[0].res.headers?.["retry-after"], undefined);
    // the same answer to the submit and to each of its 10 re-sends, the cap
    // synthetic-submit-stuck shows
    const unit = await testSealedUnit(ID);
    const answered = (sends: number) =>
        runEndpoint({
            unit,
            input: INPUT,
            mode: "replay",
            fixture: { ...fixture, calls: Array(sends).fill(fixture.calls[0]) },
        });
    const result = await answered(11);
    assertEquals(result.httpStatus, 409);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals((result.output as { code: string }).code, "conflict");
    // every one of the 11 sends was made: with one answer fewer, the last
    // send is lost in transit and the run ends without an answer to settle
    await assertRejects(
        () => answered(10),
        Error,
        "leewou job submit never answered",
    );
});

Deno.test(`${ID}: a job read lost in transit keeps the run open, and the next read settles its 80`, async () => {
    const happy = await loadFixture(`${fixturesDir}happy.json`);
    const [submitted, finished] = happy.calls.map((call) => call.res);
    const answers = [submitted, "lost" as const, finished];
    const sent: string[] = [];
    const slept: number[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input, init) => {
                sent.push(String(init?.method ?? "GET"));
                const answer = answers[sent.length - 1];
                if (answer === "lost") {
                    return Promise.reject(new TypeError("connection lost"));
                }
                return Promise.resolve(
                    new Response(JSON.stringify(answer.body), {
                        status: answer.status,
                        headers: {
                            ...answer.headers,
                            "content-type": "application/json",
                        },
                    }),
                );
            },
        }),
        sleep: (ms) => {
            slept.push(ms);
            return Promise.resolve();
        },
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    // A throw on the lost read would end the run with the job still
    // running on Leewou's side and nobody to settle what it charges.
    const result = await loaded.run(INPUT);
    assertEquals(sent, ["POST", "GET", "GET"]);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 80 });
    // the submit's Retry-After (2 s), then 15 s after the lost read
    assertEquals(slept, [2_000, 15_000]);
});

/** One answer per call, in order; "lost" (or none left) fails in transit. */
type Answer =
    | "lost"
    | { status: number; headers?: Record<string, string>; body: Json };

/** Runs the endpoint against these answers: its result, the methods it sent and the waits it took. */
const runOn = async (answers: Answer[]) => {
    const sent: string[] = [];
    const slept: number[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                sent.push(String(init?.method ?? "GET"));
                const answer = answers[sent.length - 1];
                if (answer === undefined || answer === "lost") {
                    return Promise.reject(new TypeError("connection lost"));
                }
                // A proxy's page is text; Leewou answers JSON.
                const text = typeof answer.body === "string"
                    ? answer.body
                    : JSON.stringify(answer.body);
                return Promise.resolve(
                    new Response(text, {
                        status: answer.status,
                        headers: {
                            "content-type": typeof answer.body === "string"
                                ? "text/html"
                                : "application/json",
                            ...answer.headers,
                        },
                    }),
                );
            },
        }),
        sleep: (ms) => {
            slept.push(ms);
            return Promise.resolve();
        },
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    return { result: await loaded.run(INPUT), sent, slept };
};

Deno.test(`${ID}: a gateway's 502, 503 or 504 on the submit is re-sent under the same key, and the job it started settles its 80`, async () => {
    const happy = await loadFixture(`${fixturesDir}happy.json`);
    const [submitted, finished] = happy.calls.map((call) => call.res);
    const gateways: Answer[] = [
        {
            status: 504,
            body: "<html><body><h1>504 Gateway Time-out</h1></body></html>",
        },
        { status: 502, body: null },
        // a 503 without Leewou's {error: {code}} envelope is a proxy's too
        { status: 503, body: { message: "Service Unavailable" } },
    ];
    for (const gateway of gateways) {
        const { result, sent, slept } = await runOn([
            gateway,
            submitted,
            finished,
        ]);
        // the gateway's answer, the same POST again, then the job read
        assertEquals(sent, ["POST", "POST", "GET"]);
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage.credits, { default: 80 });
        // 5 s after the gateway's answer, then the replay's Retry-After (2 s)
        assertEquals(slept, [5_000, 2_000]);
    }
});

Deno.test(`${ID}: Leewou's own 503 on the submit is its answer: relayed at once, one POST, zero usage`, async () => {
    const { result, sent } = await runOn([{
        status: 503,
        headers: { "retry-after": "60" },
        body: {
            error: {
                type: "api_error",
                code: "temporarily_unavailable",
                message:
                    "This analysis is temporarily unavailable. Retry in a minute.",
            },
        },
    }]);
    assertEquals(sent, ["POST"]);
    assertEquals(result.httpStatus, 503);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: a re-sent submit that names a job still processing is read after its Retry-After`, async () => {
    const happy = await loadFixture(`${fixturesDir}happy.json`);
    const [submitted, finished] = happy.calls.map((call) => call.res);
    const { result, sent, slept } = await runOn([
        "lost",
        { ...submitted, headers: { ...submitted.headers, "retry-after": "7" } },
        finished,
    ]);
    assertEquals(sent, ["POST", "POST", "GET"]);
    assertEquals(result.usage.credits, { default: 80 });
    // 5 s after the lost submit, then the replay's own 7 s
    assertEquals(slept, [5_000, 7_000]);
});

Deno.test(`${ID} failed (recorded): no audience data on either creator: a synthesized 422 not_enough_creators, zero usage`, async () => {
    const { fixture, result } = await replay("failed", {
        "body": {
            "platform": "instagram",
            "usernames": ["zz_no_such_handle_q8x2v", "zz_no_such_handle_k3m9t"],
        },
    });
    // OURS 422 (the job failed) / THEIRS 200 (the status read)
    assertEquals(result.httpStatus, 422);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { code: string; message: string };
    assertEquals(output.code, "not_enough_creators");
    assertEquals(
        output.message,
        (lastBody(fixture).error as { message: string }).message,
    );
});

Deno.test(`${ID} estimate: 40 per creator asked for`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        (await estimateEndpoint(unit, {
            "body": { "platform": "tiktok", "usernames": ["a", "b", "c"] },
        })).credits,
        { default: 120 },
    );
});

Deno.test(`${ID}: the gate rejects one creator and eleven, and passes ten`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    body: { "platform": "instagram", "usernames": ["redbull"] },
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    body: {
                        "platform": "instagram",
                        "usernames": [
                            "c0",
                            "c1",
                            "c2",
                            "c3",
                            "c4",
                            "c5",
                            "c6",
                            "c7",
                            "c8",
                            "c9",
                            "c10",
                        ],
                    },
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: {
            body: {
                "platform": "instagram",
                "usernames": [
                    "c0",
                    "c1",
                    "c2",
                    "c3",
                    "c4",
                    "c5",
                    "c6",
                    "c7",
                    "c8",
                    "c9",
                ],
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live: two creators compared`,
    ignore: liveSkip("leewou"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                "body": {
                    "platform": "instagram",
                    "usernames": ["natgeo", "natgeotravel"],
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const pools = Object.keys(result.usage.credits);
        assert(pools.length === 0 || pools.join() === "default", pools.join());
        const output = result.output as { status: string; result: Json };
        assertEquals(output.status, "completed");
        assert("credits_charged" in output === false);
    },
});
