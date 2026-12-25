import { assertAlmostEquals, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "desearch#web/extract";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): text body is the output, page fee only`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {
            queryParams: { url: "https://example.com", format: "markdown" },
        },
        mode: "replay",
        fixture: await loadFixture(`${chains}web-extract-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(typeof result.output, "string");
    assertEquals(result.usage, {
        credits: { default: 0.0005 },
        evidence: { page: 1 },
    });
});

Deno.test(`${ID} js=true: page fee plus the browser rendering surcharge`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { url: "https://example.com", js: "true" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}synthetic-web-extract-js.json`),
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.evidence, { page: 1, js_render: 1 });
    assertAlmostEquals(result.usage.credits.default, 0.0015, 1e-12);
});

Deno.test(`${ID} estimate: the js surcharge is promised only for js=true`, async () => {
    const unit = await testSealedUnit(ID);
    const plain = await estimateEndpoint(unit, {
        queryParams: { url: "https://example.com", js: "false" },
    });
    assertEquals(plain, {
        credits: { default: 0.0005 },
        evidence: { page: 1 },
    });
    const rendered = await estimateEndpoint(unit, {
        queryParams: { url: "https://example.com", js: "true" },
    });
    assertEquals(rendered.evidence, { page: 1, js_render: 1 });
    assertAlmostEquals(rendered.credits.default, 0.0015, 1e-12);
});

Deno.test(`${ID} schema gate: url required, closed enums, wait bounds`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}web-extract-ok.json`);
    for (
        const queryParams of <Record<string, Json>[]> [
            {},
            { url: "https://example.com", format: "pdf" },
            { url: "https://example.com", js: "yes" },
            { url: "https://example.com", js: true },
            { url: "https://example.com", wait: 30_001 },
            { url: "https://example.com", full_page: "1" },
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
            input: {
                queryParams: { url: "https://example.com", format: "markdown" },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(typeof result.output, "string");
        assertEquals(result.usage.evidence, { page: 1 });
    },
});
