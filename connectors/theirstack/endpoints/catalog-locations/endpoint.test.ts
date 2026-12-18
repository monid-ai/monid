import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "theirstack#v0/catalog/locations";
const QUERY = { "name": "Austin", "country_code": "US", "limit": 2 };

Deno.test("theirstack#v0/catalog/locations: two matches, free", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: QUERY },
        mode: "replay",
        fixture: await loadFixture(`${chains}catalog-locations.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("theirstack#v0/catalog/locations estimate: free", async () => {
    const estimate = await estimateEndpoint(await testSealedUnit(ID), {
        queryParams: QUERY,
    });
    assertEquals(estimate.credits, {});
});
