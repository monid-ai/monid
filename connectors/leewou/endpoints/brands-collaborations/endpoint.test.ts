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

const ID = "leewou#brands/collaborations";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    "body": { "platform": "instagram", "brand": "liquiddeath", "limit": 10 },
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

Deno.test(`${ID} happy: (recorded) a brand: 202, a processing poll, completed: 20 credits`, async () => {
    const { fixture, result } = await replay("happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 20 },
        evidence: { CREDIT: 20 },
    });
    // the job relays whole, its receipt lifted out
    const { credits_charged, ...job } = lastBody(fixture);
    assertEquals(credits_charged, 20);
    assertEquals(result.output, job);
});

Deno.test(`${ID} creator: (recorded) a creator: completed on the submit: 20 credits`, async () => {
    const { fixture, result } = await replay("creator", {
        "body": { "platform": "instagram", "creator": "liquiddeath" },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 20 },
        evidence: { CREDIT: 20 },
    });
    // the job relays whole, its receipt lifted out
    const { credits_charged, ...job } = lastBody(fixture);
    assertEquals(credits_charged, 20);
    assertEquals(result.output, job);
});

Deno.test(`${ID} provider error (provider-error): 400 invalid_request, zero usage, the envelope digested`, async () => {
    const { result } = await replay("provider-error", {
        "body": {
            "platform": "instagram",
            "brand": "qzxwvkjhpq",
            "match": "keyword",
            "limit": 10,
        },
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { code: string; message: string };
    assertEquals(output.code, "invalid_request");
    assert(output.message.length > 0);
});

Deno.test(`${ID} estimate: one search at Leewou's 20`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        (await estimateEndpoint(unit, {
            "body": {
                "platform": "instagram",
                "brand": "liquiddeath",
                "limit": 10,
            },
        })).credits,
        { default: 20 },
    );
});

Deno.test(`${ID}: the gate rejects both brand and creator, and neither, and passes a creator alone`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    body: {
                        "platform": "instagram",
                        "brand": "liquiddeath",
                        "creator": "natgeo",
                    },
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
                input: { body: { "platform": "instagram", "limit": 10 } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: { body: { "platform": "instagram", "creator": "natgeo" } },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live: a brand's recent posts`,
    ignore: liveSkip("leewou"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                "body": {
                    "platform": "instagram",
                    "brand": "natgeo",
                    "limit": 10,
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
        const output = result.output as { status: string };
        assertEquals(output.status, "completed");
    },
});
