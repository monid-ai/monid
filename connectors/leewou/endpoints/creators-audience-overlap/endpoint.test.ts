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

Deno.test(`${ID} synthetic-submit-stuck: a key still running after 11 re-sends settles the 409 as data, zero usage`, async () => {
    const { fixture, result } = await replay("synthetic-submit-stuck");
    assertEquals(result.httpStatus, 409);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals((result.output as { code: string }).code, "conflict");
    // exactly 12 sends (the submit, then 11 re-sends): with one fewer
    // recorded answer the last send is lost in transit, and a lost call at
    // the cap ends the run (no answer to settle as data)
    assertEquals(fixture.calls.length, 12);
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: INPUT,
                mode: "replay",
                fixture: { ...fixture, calls: fixture.calls.slice(0, 11) },
            }),
        Error,
        "leewou job submit never answered",
    );
});

Deno.test(`${ID} synthetic-key-conflict: a 409 for a key used with another body is Leewou's answer, settled as data with zero usage`, async () => {
    const { result } = await replay("synthetic-key-conflict");
    assertEquals(result.httpStatus, 409);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals((result.output as { code: string }).code, "conflict");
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
