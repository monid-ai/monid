import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "channel3#v1/similar";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const DISCLOSURE =
    "We may earn a commission when you buy through links on this page.";
const ONE_PAGE = { credits: { default: 1 }, evidence: { RESULT: 1 } };

const run = async (input: RunInput, fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });

Deno.test(`${ID} happy (recorded): one credit per page, rates stripped, disclosure added`, async () => {
    const result = await run(
        {
            body: {
                product_id: "prod-synthetic-1",
                filters: { price: { max_price: 120 } },
            },
        },
        "products-page",
    );
    assertEquals(result.usage, ONE_PAGE);
    const output = result.output as Record<string, Json>;
    assertEquals(output.disclosure, DISCLOSURE);
    assertEquals(JSON.stringify(output).includes("max_commission_rate"), false);
});

Deno.test(`${ID} an empty page is free`, async () => {
    const result = await run(
        { body: { product_id: "prod-synthetic-1" } },
        "products-empty",
    );
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${ID} an unknown seed is a 404, data and free`, async () => {
    const result = await run(
        { body: { product_id: "prod-missing" } },
        "synthetic-not-found-post",
    );
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { detail: "Product not found" });
});

Deno.test(`${ID} schema gate: the seed is required and search modes are refused`, async () => {
    const bad: Json[] = [
        {},
        { product_id: "" },
        { product_id: "prod-synthetic-1", config: { mode: "keyword" } },
        { product_id: "prod-synthetic-1", limit: 31 },
    ];
    for (const body of bad) {
        await assertRejects(
            async () =>
                await estimateEndpoint(await testSealedUnit(ID), { body }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    assertEquals(
        await estimateEndpoint(await testSealedUnit(ID), {
            body: { product_id: "prod-synthetic-1", limit: 30 },
        }),
        ONE_PAGE,
    );
});

Deno.test({
    name: `${ID} live (gated on CHANNEL3_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("channel3"),
    fn: async () => {
        // seed from a live search, so the test needs no hardcoded vendor id
        const search = await runEndpoint({
            unit: await testSealedUnit("channel3#v1/search"),
            input: { body: { query: "running shoes", limit: 1 } },
            mode: "live",
        });
        const products = (search.output as Record<string, Json>)
            .products as Record<string, Json>[];
        assert(products.length > 0, "the live search found no seed");
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { product_id: products[0].id, limit: 2 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(
            (result.output as Record<string, Json>).disclosure,
            DISCLOSURE,
        );
    },
});
