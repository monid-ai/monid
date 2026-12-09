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

const ID = "leewou#creators/reach-estimate";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    "body": {
        "platform": "instagram",
        "username": "liquiddeath",
        "content_type": "reel",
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

Deno.test(`${ID} happy: 202, a processing poll, completed: 10 credits`, async () => {
    const { fixture, result } = await replay("happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 10 },
        evidence: { CREDIT: 10 },
    });
    // the job relays whole, its receipt lifted out
    const { credits_charged, ...job } = lastBody(fixture);
    assertEquals(credits_charged, 10);
    assertEquals(result.output, job);
});

Deno.test(`${ID} synthetic-transient: a 503 on a status read keeps polling; the finished job settles its 10`, async () => {
    const { fixture, result } = await replay("synthetic-transient");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 10 },
        evidence: { CREDIT: 10 },
    });
    // the job relays whole, its receipt lifted out
    const { credits_charged, ...job } = lastBody(fixture);
    assertEquals(credits_charged, 10);
    assertEquals(result.output, job);
});

Deno.test(`${ID} failed (recorded): an unknown handle: a synthesized 404 creator_not_found, zero usage`, async () => {
    const { fixture, result } = await replay("failed", {
        "body": {
            "platform": "instagram",
            "username": "zz_no_such_handle_q8x2v",
        },
    });
    // OURS 404 (the job failed) / THEIRS 200 (the status read)
    assertEquals(result.httpStatus, 404);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { code: string; message: string };
    assertEquals(output.code, "creator_not_found");
    assertEquals(
        output.message,
        (lastBody(fixture).error as { message: string }).message,
    );
});

Deno.test(`${ID} estimate: one estimate at Leewou's 10`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        (await estimateEndpoint(unit, {
            "body": {
                "platform": "instagram",
                "username": "liquiddeath",
                "content_type": "reel",
            },
        })).credits,
        { default: 10 },
    );
});

Deno.test(`${ID}: the gate rejects TikTok and an unknown content type, and passes a video story`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    body: { "platform": "tiktok", "username": "liquiddeath" },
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
                        "username": "liquiddeath",
                        "content_type": "carousel",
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
                "username": "liquiddeath",
                "content_type": "story",
                "format": "video",
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live: a reel's reach`,
    ignore: liveSkip("leewou"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                "body": { "platform": "instagram", "username": "natgeo" },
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
        const output = result.output as { status: string };
        assertEquals(output.status, "completed");
    },
});
