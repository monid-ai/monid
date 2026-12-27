import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "adpulselabs#adpulse/search";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): flat $0.001 PER_CALL`, async () => {
    const unit = await testSealedUnit(ID);
    const input = {
        queryParams: { query: "shopify.com", region: "US", maxResults: 2 },
    };
    assertEquals(await estimateEndpoint(unit, input), {
        credits: { default: 0.001 },
        evidence: { CALL: 1 },
    });
    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${chains}google-ads-search-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.001 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.count, 2);
    const items = output.items as Record<string, unknown>[];
    assertEquals(items.length, 2);
    assertEquals(items[0].advertiserName, "Shopify Inc.");
    assertEquals(items[0].domain, "shopify.com");
    assertEquals(typeof items[0].creativeId, "string");
});

Deno.test(`${ID} provider error (recorded 401): free, raw body passes through`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { query: "example.com" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}unauthorized-query.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { error: "unauthorized" });
});

Deno.test(`${ID} schema gate: query required, strict keys, enums and bounds`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}unauthorized-query.json`);
    const invalid: Record<string, string | number | boolean>[] = [
        {},
        { query: "" },
        { query: "shopify.com", format: "AUDIO" },
        { query: "shopify.com", dateRangePreset: "LAST_365_DAYS" },
        { query: "shopify.com", sortBy: "CLICKS" },
        { query: "shopify.com", maxResults: 0 },
        { query: "shopify.com", maxResults: 51 },
        { query: "shopify.com", unknownKey: "x" },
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
    await assertInputAccepted({
        unit,
        input: {
            queryParams: {
                query: "shopify.com",
                region: "US",
                format: "TEXT",
                platform: "SEARCH,YOUTUBE",
                dateRangePreset: "LAST_30_DAYS",
                sortBy: "LAST_ACTIVITY_DATE",
                includeDetails: true,
                includeAdText: true,
                politicalAds: false,
                maxResults: 50,
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live (gated on ADPULSELABS_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("adpulselabs"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                queryParams: {
                    query: "shopify.com",
                    region: "US",
                    maxResults: 1,
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // Assert usage shape only; exact rates are covered in replay/estimate tests.
        assertEquals(result.usage.evidence, { CALL: 1 });
        assertEquals(typeof result.usage.credits.default, "number");
        const items = (result.output as Record<string, unknown>)
            .items as Record<string, unknown>[];
        assert(Array.isArray(items) && items.length > 0);
        assertEquals(typeof items[0].creativeId, "string");
    },
});
