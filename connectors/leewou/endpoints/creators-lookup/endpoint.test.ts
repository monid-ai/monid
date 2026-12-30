import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "leewou#creators/lookup";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    "queryParams": { "platform": "instagram", "query": "liquidd", "limit": 2 },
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

Deno.test(`${ID} happy (recorded): free, the answer relays untouched`, async () => {
    const { fixture, result } = await replay("happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} provider error (provider-error): 401 invalid_api_key, zero usage, the envelope digested`, async () => {
    const { result } = await replay("provider-error", {
        queryParams: { "platform": "instagram", "query": "liquidd" },
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { code: string; message: string };
    assertEquals(output.code, "invalid_api_key");
    assert(output.message.length > 0);
});

Deno.test(`${ID}: the gate rejects a limit of 11 and an empty query, and passes a limit of 10`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    queryParams: {
                        "platform": "instagram",
                        "query": "liquidd",
                        "limit": 11,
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
                input: {
                    queryParams: { "platform": "instagram", "query": "" },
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
            queryParams: {
                "platform": "instagram",
                "query": "liquidd",
                "limit": 10,
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live: a creators list`,
    ignore: liveSkip("leewou"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                "queryParams": {
                    "platform": "youtube",
                    "query": "natgeo",
                    "limit": 1,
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
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assert(Array.isArray((result.output as Record<string, Json>).creators));
    },
});
