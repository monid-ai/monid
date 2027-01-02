import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "getprospect#search/suggest";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const BODY: Json = { "type": "location", "query": "aust" };
const LIVE_BODY: Json = { "type": "industry", "query": "soft" };

async function replay(scenario: string) {
    const fixture = await loadFixture(`${fixturesDir}${scenario}.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: BODY },
        mode: "replay",
        fixture,
    });
    return { result, sent: fixture.calls[0].res.body };
}

Deno.test(`${ID} happy (synthetic): free`, async () => {
    const { result, sent } = await replay("synthetic-happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, sent);
});

Deno.test(`${ID} provider error: a refused key is a free 503`, async () => {
    const { result } = await replay("synthetic-provider-error");
    assertEquals(result.httpStatus, 503);
    assertEquals(result.providerHttpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: the schema gate`, async () => {
    const unit = await testSealedUnit(ID);
    const refused: Json[] = [{}, { "type": "person", "query": "jane" }, {
        "type": "location",
        "limit": 26,
    }];
    for (const body of refused) {
        await assertRejects(
            () => estimateEndpoint(unit, { body }),
            Error,
            "INVALID_INPUT",
        );
    }
    const accepted: Json[] = [{
        "type": "technology",
        "query": "word",
        "limit": 5,
    }, { "type": "location" }];
    for (const body of accepted) await estimateEndpoint(unit, { body });
});

Deno.test({
    name: `${ID} live (gated on GETPROSPECT_API_KEY)`,
    ignore: liveSkip("getprospect"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: LIVE_BODY },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals((result.output as { success: boolean }).success, true);
        assertEquals(Object.keys(result.usage.credits), []);
    },
});
