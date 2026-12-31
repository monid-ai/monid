import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "omakase#companies/search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const QUERY = { prefecture: "13", industry: "E", limit: 2 };

const replay = async (
    scenario: string,
    queryParams: Record<string, Json> = QUERY,
) => {
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-${scenario}.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams },
        mode: "replay",
        fixture,
    });
    return { result, body: fixture.calls[0].res.body };
};

const estimate = async (queryParams: Record<string, Json>) =>
    estimateEndpoint(await testSealedUnit(ID), { queryParams });

Deno.test(`${ID} happy (synthetic): two companies and a cursor, free`, async () => {
    const { result } = await replay("happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        companies: [
            {
                id: "0000000000000001",
                name: "架空見本第一株式会社",
                prefecture: "13",
                industry: "E",
            },
            {
                id: "0000000000000002",
                name: "架空見本第二株式会社",
                prefecture: "13",
                industry: "E",
            },
        ],
        next_cursor:
            "synthetic-cursor-20000000000000000000000000000000000000000000000",
    });
});

Deno.test(`${ID} provider error (synthetic 401): zero usage, the envelope digested`, async () => {
    const { result, body } = await replay("provider-error");
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "A valid Data API bearer key is required.",
        error_code: "invalid_key",
        raw: body,
    });
});

Deno.test(`${ID}: the schema gate refuses bad input before the wire`, async () => {
    for (
        const bad of [
            {},
            { limit: 5 },
            {
                cursor:
                    "synthetic-cursor-20000000000000000000000000000000000000000000000",
            },
            { q: "" },
            { q: "  " },
            { q: "架空\n見本" },
            { q: "架".repeat(121) },
            { q: "架空", cursor: "synthetic-too-short" },
            { prefecture: "00" },
            { prefecture: "48" },
            { prefecture: "1" },
            { industry: "U" },
            { industry: "e" },
            { q: "架空", limit: 0 },
            { q: "架空", limit: 26 },
            { q: "架空", page: 2 },
        ] as Record<string, Json>[]
    ) {
        await assertRejects(
            () => replay("happy", bad),
            Error,
            "INVALID_INPUT",
            JSON.stringify(bad),
        );
    }
});

Deno.test(`${ID}: the schema gate accepts every documented form`, async () => {
    for (
        const good of [
            { q: "架空" },
            { q: "架".repeat(120) },
            { prefecture: "01" },
            { prefecture: "47" },
            { industry: "A" },
            {
                industry: "T",
                limit: 25,
                cursor:
                    "synthetic-cursor-20000000000000000000000000000000000000000000000",
            },
            { q: "架空", prefecture: "13", industry: "E", limit: 1 },
        ] as Record<string, Json>[]
    ) {
        assertEquals((await estimate(good)).credits, {});
    }
});

Deno.test({
    name: `${ID} live (gated on OMAKASE_API_KEY)`,
    ignore: liveSkip("omakase"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { queryParams: { prefecture: "13", limit: 1 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        assertEquals(result.usage.credits, {});
        // messages only: a diff would print a real company
        const { companies, next_cursor } = result.output as Record<
            string,
            Json
        >;
        assert(Array.isArray(companies), "companies is not an array");
        assert(companies.length > 0, "the search returned no company");
        const { id, name } = companies[0] as Record<string, Json>;
        assert(typeof id === "string", "id is not a string");
        assert(typeof name === "string", "name is not a string");
        assert(
            next_cursor === null || typeof next_cursor === "string",
            "next_cursor is neither a string nor null",
        );
    },
});
