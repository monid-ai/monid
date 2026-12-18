import {
    assert,
    assertAlmostEquals,
    assertEquals,
    assertRejects,
} from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "desearch#twitter";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): array body, 10-post minimum fold is the bill`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { query: "bittensor", sort: "Latest" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}x-search-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // record trimmed the page to 2 posts: below the vendor's 10-post
    // minimum, so 10 posts x $0.00015 — no claim in an array body
    assertEquals(result.usage.evidence, { RESULT: 10 });
    assertEquals(Object.keys(result.usage.credits), ["default"]);
    assertAlmostEquals(result.usage.credits.default, 0.0015, 1e-12);
    assertEquals("mismatch" in result.usage, false);
    assert(Array.isArray(result.output));
    assertEquals((result.output as unknown[]).length, 2);
});

Deno.test(`${ID} unique posts above the minimum: a repeated id bills once`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { query: "bittensor" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}synthetic-x-search-dupes.json`),
    });
    assertEquals(result.isProviderError, false);
    assertEquals((result.output as unknown[]).length, 12);
    assertEquals(result.usage.evidence, { RESULT: 11 });
    assertAlmostEquals(result.usage.credits.default, 0.00165, 1e-12);
});

Deno.test(`${ID} empty page: charged the vendor's 10-post minimum`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { query: "zxqv no such phrase" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}synthetic-x-search-empty.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, []);
    assertEquals(result.usage.evidence, { RESULT: 10 });
});

Deno.test(`${ID} estimate: one page reserves 20 posts`, async () => {
    const unit = await testSealedUnit(ID);
    const usage = await estimateEndpoint(unit, {
        queryParams: { query: "bittensor" },
    });
    assertEquals(usage.evidence, { RESULT: 20 });
    assertAlmostEquals(usage.credits.default, 0.003, 1e-12);
});

Deno.test(`${ID} schema gate: query required and capped, sort closed, strict`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}synthetic-x-search-dupes.json`);
    for (
        const queryParams of <Record<string, Json>[]> [
            {},
            { query: "" },
            { query: "x".repeat(513) },
            { query: "q", sort: "Newest" },
            { query: "q", count: 20 },
            { query: "q", cursor: "abc" },
        ]
    ) {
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
});

Deno.test({
    name: `${ID} live (gated on DESEARCH_API_KEY)`,
    ignore: liveSkip("desearch"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { query: "bittensor", sort: "Latest" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assert(Array.isArray(result.output));
        assert((result.usage.evidence.RESULT ?? 0) >= 10);
    },
});
