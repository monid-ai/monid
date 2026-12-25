import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "desearch#web";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): cost_usd claim equals the fold, output is {data}`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { query: "bittensor subnet" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}web-search-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.001 },
        evidence: { RESULT: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(Object.keys(output), ["data"]);
    assertEquals((output.data as unknown[]).length, 2); // record trims
});

Deno.test(`${ID} no results: data [] is not charged`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { query: "zxqv no such phrase" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}synthetic-web-search-empty.json`),
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals(result.output, { data: [] });
});

Deno.test(`${ID} provider error (recorded 401): zero usage, detail surfaced`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { query: "test" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}provider-error.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Invalid API key",
        raw: { detail: "Invalid API key" },
    });
});

Deno.test(`${ID} schema gate: blank query, start bounds, strict`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}web-search-ok.json`);
    for (
        const queryParams of <Record<string, Json>[]> [
            {},
            { query: "   " },
            { query: "q", start: -1 },
            { query: "q", start: 101 },
            { query: "q", page: 2 },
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
            input: { queryParams: { query: "bittensor subnet" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage.evidence, { RESULT: 1 });
        assertEquals(result.usage.credits, { default: 0.001 });
    },
});
