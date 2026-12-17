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
import { directTransport, Engine } from "@monid/connector-engine";

const ID = "channel3#v1/products/{product_id}";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const DISCLOSURE =
    "We may earn a commission when you buy through links on this page.";
const FREE = { credits: {}, evidence: {} };

const run = async (input: RunInput, fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });

Deno.test(`${ID} happy (recorded): free, rates stripped, the disclosure follows the links`, async () => {
    // replay matches the exact wire URL, `?website_ids=bestbuy.com` included
    const fixture = await loadFixture(`${FIXTURES}product.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { product_id: "c3RkRMP" },
            queryParams: { website_ids: ["bestbuy.com"] },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, FREE);
    const raw = fixture.calls[0].res.body as Record<string, Json>;
    assert(JSON.stringify(raw).includes("max_commission_rate"));
    const output = result.output as Record<string, Json>;
    // the bare product, the notice merged beside its offers, and the
    // retailer constraint honoured: one offer, from the retailer asked for
    assertEquals(output.id, "c3RkRMP");
    assertEquals(output.disclosure, DISCLOSURE);
    assertEquals(JSON.stringify(output).includes("max_commission_rate"), false);
    const offers = output.offers as Record<string, Json>[];
    assertEquals(offers.map((offer) => offer.domain), ["bestbuy.com"]);
});

Deno.test(`${ID} an unknown id is a 404: data, free, no disclosure`, async () => {
    const result = await run(
        { pathParams: { product_id: "prod-missing" } },
        "synthetic-product-not-found",
    );
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
    assertEquals(result.output, { detail: "Product not found" });
});

Deno.test(`${ID} wire: the path id is percent-encoded and retailers travel as repeated keys`, async () => {
    const urls: string[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input) => {
                urls.push(String(input));
                return Promise.resolve(
                    new Response(JSON.stringify({ id: "a/b" }), {
                        status: 200,
                        headers: { "content-type": "application/json" },
                    }),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({ pathParams: { product_id: "a/b" } });
    await loaded.run({
        pathParams: { product_id: "p" },
        queryParams: { website_ids: ["nike.com", "footlocker.com"] },
    });
    assertEquals(urls, [
        "https://api.trychannel3.com/v1/products/a%2Fb",
        "https://api.trychannel3.com/v1/products/p?website_ids=nike.com&website_ids=footlocker.com",
    ]);
});

Deno.test(`${ID} schema gate: no dot segment, no whitespace, strict query`, async () => {
    const bad: RunInput[] = [
        { pathParams: { product_id: "." } },
        { pathParams: { product_id: ".." } },
        { pathParams: { product_id: "a b" } },
        { pathParams: { product_id: "" } },
        { pathParams: { product_id: "p" }, queryParams: { currency: "JPY" } },
        {
            pathParams: { product_id: "p" },
            queryParams: { website: "nike.com" },
        },
    ];
    for (const input of bad) {
        await assertRejects(
            async () => await estimateEndpoint(await testSealedUnit(ID), input),
            Error,
            "INVALID_INPUT",
            JSON.stringify(input),
        );
    }
    assertEquals(
        await estimateEndpoint(await testSealedUnit(ID), {
            pathParams: { product_id: "..a" },
            queryParams: { language: "pl", country: "PL", currency: "PLN" },
        }),
        FREE,
    );
});

Deno.test({
    name: `${ID} live (gated on CHANNEL3_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("channel3"),
    fn: async () => {
        const search = await runEndpoint({
            unit: await testSealedUnit("channel3#v1/search"),
            input: { body: { query: "running shoes", limit: 1 } },
            mode: "live",
        });
        const products = (search.output as Record<string, Json>)
            .products as Record<string, Json>[];
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { pathParams: { product_id: String(products[0].id) } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, FREE);
        assertEquals(
            (result.output as Record<string, Json>).disclosure,
            DISCLOSURE,
        );
    },
});
