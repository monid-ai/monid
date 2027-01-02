import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "dataforb2b#search/companies";
const FILTERS = {
    op: "and",
    conditions: [
        { column: "industry", type: "=", value: "software development" },
        { column: "country_iso_code", type: "=", value: "FR" },
        { column: "employee_count", type: "in", value: ["51-200"] },
    ],
};

const search = async (fixture: string, body: Json) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });

Deno.test("dataforb2b#search/companies: the credits_used receipt bills and leaves the payload; the card agrees", async () => {
    const fixture = await loadFixture(
        `${chains}synthetic-search-companies.json`,
    );
    const { credits_used, ...payload } =
        (fixture.calls[0].res as { body: Record<string, Json> }).body;
    const result = await search("synthetic-search-companies.json", {
        filters: FILTERS,
        count: 2,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(credits_used, 2);
    assertEquals(result.usage, {
        credits: { records: 2 },
        evidence: { RESULT: 2 },
    });
    assertEquals(result.output, payload);
});

Deno.test("dataforb2b#search/companies: an empty search settles zero", async () => {
    const result = await search("search-empty.json", {
        filters: FILTERS,
        count: 25,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, {});
});

Deno.test("dataforb2b#search/companies: 402 is data, zero usage", async () => {
    const result = await search("insufficient-credits.json", {
        filters: FILTERS,
        count: 25,
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("dataforb2b#search/companies: estimate is one record per requested result", async () => {
    const unit = await testSealedUnit(ID);
    const estimate = await estimateEndpoint(unit, {
        body: { filters: FILTERS, count: 10 },
    });
    assertEquals(estimate.credits, { records: 10 });
});

Deno.test("dataforb2b#search/companies: count and the company operators are gated", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${chains}synthetic-search-companies.json`,
    );
    const exclude = (type: string): Json => ({
        filters: {
            op: "and",
            conditions: [{ column: "technology", type, value: ["Salesforce"] }],
        },
        count: 1,
    });
    const rejected: Json[] = [
        { filters: FILTERS },
        { filters: FILTERS, count: 1001 },
        // a people-search operator
        exclude("not_like"),
    ];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    const accepted = await runEndpoint({
        unit,
        input: { body: exclude("not_in") },
        mode: "replay",
        fixture,
    });
    assertEquals(accepted.isProviderError, false);
});

Deno.test({
    name: "dataforb2b#search/companies live (gated on DATAFORB2B_API_KEY)",
    ignore: liveSkip("dataforb2b"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { body: { filters: FILTERS, count: 1 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(typeof result.usage.credits.records, "number");
    },
});
