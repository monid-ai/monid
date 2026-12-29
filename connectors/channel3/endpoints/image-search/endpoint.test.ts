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

const ID = "channel3#v1/image-search";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const DISCLOSURE =
    "We may earn a commission when you buy through links on this page.";
const IMAGE = "https://cdn.example.com/shoe.jpg";
const ONE_PAGE = { credits: { default: 1 }, evidence: { RESULT: 1 } };
// the vendor fetches the image itself: set CHANNEL3_E2E_IMAGE_URL to an
// image it can reach (v1 found a Channel3-CDN product image works)
const LIVE_IMAGE = Deno.env.get("CHANNEL3_E2E_IMAGE_URL");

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

const rejects = async (body: Json) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(ID), { body }),
        Error,
        "INVALID_INPUT",
        JSON.stringify(body),
    );

Deno.test(`${ID} happy (recorded): one credit per page, rates stripped, disclosure added`, async () => {
    const fixture = await loadFixture(`${FIXTURES}products-page.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { image_url: IMAGE, segment: "AUTO", limit: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, ONE_PAGE);
    const raw = fixture.calls[0].res.body as Record<string, Json>;
    assert(JSON.stringify(raw).includes("max_commission_rate"));
    // every product relayed, both rate keys gone, the notice beside them
    assertEquals(result.output, {
        ...(withoutRates(raw) as Record<string, Json>),
        disclosure: DISCLOSURE,
    });
    assertEquals(
        ((result.output as Record<string, Json>).products as Json[]).length,
        (raw.products as Json[]).length,
    );
});

Deno.test(`${ID} an empty page is free`, async () => {
    const result = await run(
        { body: { image_url: IMAGE } },
        "products-empty",
    );
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${ID} provider error: a 403 is data and bills nothing`, async () => {
    const result = await run(
        { body: { image_url: IMAGE } },
        "synthetic-forbidden-post",
    );
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { message: "Forbidden" });
});

Deno.test(`${ID} schema gate: the image URL is required on every page, and image only`, async () => {
    await rejects({ page_token: "page-token-synthetic-2" });
    await rejects({ image_url: null });
    await rejects({ image_url: IMAGE, query: "shoes" });
    await rejects({ image_url: IMAGE, base64_image: "iVBORw0KGgo=" });
    await rejects({ image_url: IMAGE, config: { mode: "keyword" } });
    await rejects({ image_url: IMAGE, config: { collection_id: "col_1" } });
    for (
        const image_url of [
            "data:image/png;base64,iVBORw0KGgo=",
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk",
            "file:///tmp/shoe.png",
            "http://127.0.0.1/shoe.png",
            "http://localhost/shoe.png",
        ]
    ) {
        await rejects({ image_url });
    }
    assertEquals(
        await estimateEndpoint(await testSealedUnit(ID), {
            body: { image_url: IMAGE, page_token: "page-token-synthetic-2" },
        }),
        ONE_PAGE,
    );
});

Deno.test({
    name:
        `${ID} live (gated on CHANNEL3_CREDENTIALS_API_KEY and CHANNEL3_E2E_IMAGE_URL)`,
    // without the image the test reports ignored, never a silent pass
    ignore: liveSkip("channel3") || !LIVE_IMAGE,
    fn: async () => {
        assert(LIVE_IMAGE, "ignore gates on CHANNEL3_E2E_IMAGE_URL");
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { image_url: LIVE_IMAGE, limit: 2 } },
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
    },
});
