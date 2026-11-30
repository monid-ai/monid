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
    const result = await run(
        { body: { image_url: IMAGE, segment: "AUTO", limit: 2 } },
        "products-page",
    );
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, ONE_PAGE);
    const output = result.output as Record<string, Json>;
    assertEquals(output.disclosure, DISCLOSURE);
    assertEquals(JSON.stringify(output).includes("max_commission_rate"), false);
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
    name: `${ID} live (gated on CHANNEL3_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("channel3"),
    fn: async () => {
        // the vendor fetches the image itself: set CHANNEL3_E2E_IMAGE_URL to
        // an image it can reach (v1 found a Channel3-CDN product image works)
        const image = Deno.env.get("CHANNEL3_E2E_IMAGE_URL");
        if (!image) return;
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { image_url: image, limit: 2 } },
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
