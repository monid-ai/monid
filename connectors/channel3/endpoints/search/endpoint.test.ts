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

const ID = "channel3#v1/search";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const DISCLOSURE =
    "We may earn a commission when you buy through links on this page.";
const ONE_PAGE = { credits: { default: 1 }, evidence: { RESULT: 1 } };

/** The vendor body with the two rate keys removed at any depth. */
const withoutRates = (value: Json): Json => {
    if (Array.isArray(value)) return value.map(withoutRates);
    if (value === null || typeof value !== "object") return value;
    return Object.fromEntries(
        Object.entries(value)
            .filter(([key]) =>
                !["max_commission_rate", "best_commission_rate"].includes(key)
            )
            .map(([key, inner]) => [key, withoutRates(inner)]),
    );
};

const run = async (input: RunInput, fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });

const rejects = async (input: RunInput) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(ID), input),
        Error,
        "INVALID_INPUT",
        JSON.stringify(input),
    );

const accepts = async (input: RunInput) =>
    assertEquals(
        await estimateEndpoint(await testSealedUnit(ID), input),
        ONE_PAGE,
        JSON.stringify(input),
    );

Deno.test(`${ID} happy (recorded): one credit per page, rates stripped, the rest relayed, disclosure added`, async () => {
    const fixture = await loadFixture(`${FIXTURES}products-page.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { query: "running shoes", limit: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // two products, one credit: the count never scales with the page
    assertEquals(result.usage, ONE_PAGE);
    const raw = fixture.calls[0].res.body as Record<string, Json>;
    assert(JSON.stringify(raw).includes("max_commission_rate"));
    // every other field arrives as the vendor sent it, the ones no
    // published schema describes included, with the notice beside them
    assertEquals(result.output, {
        ...(withoutRates(raw) as Record<string, Json>),
        disclosure: DISCLOSURE,
    });
    assertEquals(
        ((result.output as Record<string, Json>).products as Json[]).length,
        2,
    );
});

Deno.test(`${ID} a later page sent by token alone is another credit`, async () => {
    const fixture = await loadFixture(`${FIXTURES}products-page.json`);
    const token = (fixture.calls[0].res.body as Record<string, Json>)
        .next_page_token as string;
    const result = await run({ body: { page_token: token } }, "products-page");
    assertEquals(result.usage, ONE_PAGE);
});

Deno.test(`${ID} an empty page is free and still carries the disclosure`, async () => {
    const result = await run(
        { body: { query: "nothing matches this" } },
        "products-empty",
    );
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals(
        (result.output as Record<string, Json>).disclosure,
        DISCLOSURE,
    );
});

Deno.test(`${ID} a 2xx body without a product list records 0 and does not fail`, async () => {
    const result = await run(
        { body: { query: "trail running shoes" } },
        "synthetic-products-missing",
    );
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${ID} provider errors are zero-billed data, body untouched`, async () => {
    for (
        const [fixture, status] of [
            ["synthetic-forbidden-post", 403],
            ["synthetic-validation-error-post", 422],
        ] as const
    ) {
        const loaded = await loadFixture(`${FIXTURES}${fixture}.json`);
        const result = await run(
            {
                body: {
                    query: "shoes",
                    filters: { category_ids: ["not-a-category"] },
                },
            },
            fixture,
        );
        assertEquals(result.httpStatus, status, fixture);
        assertEquals(result.isProviderError, true, fixture);
        assertEquals(result.usage, { credits: {}, evidence: {} }, fixture);
        // no disclosure on an error: the hook runs on 2xx only
        assertEquals(result.output, loaded.calls[0].res.body, fixture);
    }
});

Deno.test(`${ID} schema gate: at least one of query, image_url or page_token`, async () => {
    const bad: Json[] = [{}, { limit: 5 }, { query: null }, { query: "" }];
    for (const body of bad) {
        await rejects({ body });
    }
    await accepts({ body: { query: "running shoes" } });
    await accepts({ body: { image_url: "https://cdn.example.com/shoe.jpg" } });
    await accepts({ body: { page_token: "abc" } });
    // the other two may be null beside the one that carries the search
    await accepts({
        body: { query: "shoes", image_url: null, page_token: null },
    });
});

Deno.test(`${ID} schema gate: strict at every depth, unsupported fields refused`, async () => {
    const bad: Json[] = [
        { querry: "shoes" },
        { query: "shoes", base64_image: "iVBORw0KGgo=" },
        {
            image_url: "https://cdn.example.com/shoe.jpg",
            base64_image: "iVBORw0KGgo=",
        },
        { query: "shoes", filters: { brand_id: ["x"] } },
        { query: "shoes", filters: { price: { min_price: 1, cents: 2 } } },
        { query: "shoes", config: { collection_id: "col_1" } },
        { query: "shoes", config: { offer_refresh_timeout_ms: 5000 } },
        {
            query: "shoes",
            filters: {
                numeric_attributes: {
                    "screen-size": { min: 13, max: 16, unit: "in", step: 1 },
                },
            },
        },
    ];
    for (const body of bad) {
        await rejects({ body });
    }
});

Deno.test(`${ID} schema gate: bounds, image URL pattern, no stray query parameter`, async () => {
    await rejects({ body: { query: "shoes", limit: 31 } });
    await accepts({ body: { query: "shoes", limit: 30 } });
    await rejects({ body: { query: "shoes", limit: 0 } });
    for (
        const image_url of [
            "data:image/png;base64,iVBORw0KGgo=",
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk",
            "file:///tmp/shoe.png",
            "http://127.0.0.1/shoe.png",
            "http://localhost/shoe.png",
        ]
    ) {
        await rejects({ body: { image_url } });
    }
    await rejects({ body: { query: "shoes" }, queryParams: { debug: "1" } });
});

Deno.test(`${ID} schema gate: the live OpenAPI additions are accepted`, async () => {
    await accepts({
        body: {
            query: "laptop",
            config: { language: "pl", country: "PL", currency: "PLN" },
        },
    });
    await accepts({
        body: {
            query: "laptop",
            filters: {
                requires_sticker: true,
                numeric_attributes: {
                    "screen-size": { min: 13, max: 16, unit: "in" },
                    "battery-life": { min: 10, unit: "h" },
                    "core-count": { min: 8 },
                },
            },
        },
    });
    for (const mode of ["default", "keyword", "agentic"]) {
        await accepts({ body: { query: "laptop", config: { mode } } });
    }
});

Deno.test({
    name: `${ID} live (gated on CHANNEL3_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("channel3"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { query: "running shoes", limit: 2 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, Json>;
        assert(Array.isArray(output.products));
        assertEquals(output.disclosure, DISCLOSURE);
        assertEquals(
            JSON.stringify(output).includes("_commission_rate"),
            false,
        );
        // shape, not amounts: an empty live page settles at nothing
        const pages = result.usage.evidence.RESULT;
        assert(
            pages === 0 || pages === 1,
            `pages must be 0 or 1, got ${pages}`,
        );
    },
});
