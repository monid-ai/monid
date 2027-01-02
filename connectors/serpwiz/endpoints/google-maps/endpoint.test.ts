import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "serpwiz#v1/google/maps";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): 1 query whatever the place count`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { q: "coffee shops in seattle", num: 3 } },
        mode: "replay",
        fixture: await loadFixture(`${chains}maps-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.0001125 },
        evidence: { CALL: 1 },
    });
    const results = (result.output as Record<string, unknown>)
        .results as Record<string, unknown>[];
    assertEquals(results.length, 2); // trimmed from 3
    assertEquals(results[0].title, "Storyville Coffee Pike Place");
    assertEquals(typeof results[0].placeId, "string");
    assert("location" in results[0]);
});

Deno.test(`${ID} provider error (recorded 401): free, raw body passes through`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { q: "anything" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}provider-error.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    const error = output.error as Record<string, unknown>;
    assertEquals(error.code, "unauthorized");
});

Deno.test(`${ID} schema gate: strict keys, documented bounds`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}provider-error.json`);
    const invalid: Record<string, string | number>[] = [
        { q: "anything", num: 201 },
        { q: "anything", zoom: 22 },
        { q: "anything", radius_km: 101 },
        { q: "anything", reviews: 2 },
        { q: "anything", reviews_sort: "oldest" },
        { q: "anything", query: "alias not mirrored" },
    ];
    for (const queryParams of invalid) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    // passing near-twins: the gate is not too wide
    const valid: Record<string, string | number>[] = [
        { q: "anything", num: 200 },
        { q: "anything", zoom: 21 },
        { q: "anything", lat: 47.6, lng: -122.3, radius_km: 100 },
        { q: "anything", reviews: 1 },
        { q: "anything", reviews: 1, reviews_sort: "newest" },
    ];
    for (const queryParams of valid) {
        await estimateEndpoint(unit, { queryParams });
    }
});

Deno.test({
    name: `${ID} live (gated on SERPWIZ_API_KEY)`,
    ignore: liveSkip("serpwiz"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { q: "coffee shops in seattle", num: 2 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const results = (result.output as Record<string, unknown>)
            .results as Record<string, unknown>[];
        assert(Array.isArray(results) && results.length > 0);
        assertEquals(typeof results[0].title, "string");
    },
});
