import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "elsinore#resolve";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (captured 2026-12-09): a store URL resolves to a tracked seller id`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}resolve-ok.json`);
    const result = await runEndpoint({
        unit,
        input: {
            queryParams: {
                url: "https://shop.tiktok.com/us/store/shop/7495173442985953451",
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
    const output = result.output as Record<string, unknown>;
    assertEquals(output.seller_id, "7495173442985953451");
    assertEquals(output.tracked, true);
});

Deno.test(`${ID} blank input (captured 2026-12-09): the 400 is data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { url: " " } },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}resolve-blank-400.json`),
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: an empty or missing url is rejected by the compiled schema`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const queryParams of [{ url: "" }, {}] as Record<string, string>[]
    ) {
        await assertRejects(
            () => runEndpoint({ unit, input: { queryParams }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
        );
    }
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
                queryParams: {
                    url: "https://shop.tiktok.com/us/store/shop/7495173442985953451",
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const output = result.output as Record<string, unknown>;
        assertEquals(typeof output.resolved, "boolean");
        assertEquals(typeof output.seller_id, "string");
    },
});
