import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "elsinore#stores/{seller_id}/products";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (captured 2026-12-09): sort=rising orders by daily_rate, FREE settle`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}store-products-ok.json`);
    const result = await runEndpoint({
        unit,
        input: {
            pathParams: { seller_id: "7495173442985953451" },
            queryParams: { sort: "rising", limit: 3 },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
    const rates = (result.output as { products: { daily_rate: number }[] })
        .products.map((p) => p.daily_rate);
    assertEquals(rates.length, 3);
    assertEquals([...rates].sort((a, b) => b - a), rates);
});

Deno.test(`${ID} provider error (synthetic 404): the error is data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { seller_id: "1000000000000000001" } },
        mode: "replay",
        fixture: await loadFixture(
            `${FIXTURES}synthetic-store-products-404.json`,
        ),
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: an unknown sort is rejected by the compiled schema`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    pathParams: { seller_id: "7495173442985953451" },
                    queryParams: { sort: "gmv" },
                },
                mode: "replay",
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    // keyless API: ELSINORE_API_KEY only opts a run in; no credential is sent
    name: `${ID} live (gated on ELSINORE_API_KEY)`,
    ignore: liveSkip("elsinore"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                pathParams: { seller_id: "7495173442985953451" },
                queryParams: { sort: "new", limit: 2 },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const products = (result.output as { products: unknown[] }).products;
        assertEquals(Array.isArray(products), true);
    },
});
