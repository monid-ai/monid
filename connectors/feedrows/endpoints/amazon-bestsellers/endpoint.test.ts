import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "feedrows#amazon/bestsellers";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = { queryParams: { category: "electronics", country: "US" } };

const replay = async (fixtureName: string, input: RunInput = INPUT) => ({
    unit: await testSealedUnit(ID),
    input,
    mode: "replay" as const,
    fixture: await loadFixture(`${fixturesDir}${fixtureName}.json`),
});

Deno.test(`${ID} happy (synthetic): a page with rows is one credit`, async () => {
    const options = await replay("synthetic-happy");
    const result = await runEndpoint(options);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CREDIT: 1 },
    });
    assertEquals(result.output, {
        ...(options.fixture.calls[0].res.body as Record<string, Json>),
        meta: { request_id: "req_synthetic0000001" },
    });
});

Deno.test(`${ID} empty (synthetic): a page without rows is free`, async () => {
    const result = await runEndpoint(await replay("synthetic-empty"));
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { CREDIT: 0 } });
    const { data } = result.output as { data: { products: Json } };
    assertEquals(data.products, []);
});

Deno.test(`${ID} provider error (synthetic 502): zero usage`, async () => {
    const result = await runEndpoint(await replay("synthetic-provider-error"));
    assertEquals(result.httpStatus, 502);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        code: "upstream_error",
        message: "The platform did not answer. Please try again.",
        retryable: true,
    });
});

Deno.test(`${ID}: the schema gate, with passing near twins`, async () => {
    const rejected: Record<string, Json>[] = [
        { category: "electronics", page: 3 },
        { category: "electronics", country: "US", not_a_param: "x" },
    ];
    for (const queryParams of rejected) {
        const options = await replay("synthetic-happy", { queryParams });
        await assertRejects(() => runEndpoint(options), Error, "INVALID_INPUT");
    }
    const accepted: Record<string, Json>[] = [
        {
            category: "electronics",
            page: 2,
            type: "movers-and-shakers",
            country: "DE",
        },
        { cursor: "synthetic-cursor" },
    ];
    for (const queryParams of accepted) {
        await assertInputAccepted(
            await replay("synthetic-happy", { queryParams }),
        );
    }
});

Deno.test({
    name: `${ID} live (gated on FEEDROWS_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("feedrows"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: INPUT,
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        const { data, meta } = result.output as {
            data: { products: Json };
            meta: object;
        };
        assertEquals(Array.isArray(data.products), true);
        assertEquals(Object.keys(meta), ["request_id"]);
        assertEquals(Object.keys(result.usage.evidence), ["CREDIT"]);
    },
});
