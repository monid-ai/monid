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
const ID = "dataforb2b#search/people";
const FILTERS = {
    op: "and",
    conditions: [
        { column: "current_title", type: "like", value: "software engineer" },
        { column: "profile_country", type: "=", value: "US" },
    ],
};

const search = async (fixture: string, body: Json) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });

Deno.test("dataforb2b#search/people: the credits_used receipt bills and leaves the payload; the card agrees", async () => {
    const fixture = await loadFixture(`${chains}synthetic-search-people.json`);
    const { credits_used, ...payload } =
        (fixture.calls[0].res as { body: Record<string, Json> }).body;
    const result = await search("synthetic-search-people.json", {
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

Deno.test("dataforb2b#search/people: a receipt off the card bills, the fold rides out as a mismatch", async () => {
    const fixture = await loadFixture(`${chains}synthetic-search-people.json`);
    const res = fixture.calls[0].res as { body: Record<string, Json> };
    res.body = { ...res.body, credits_used: 1.5 };
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { filters: FILTERS, count: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, {
        credits: { records: 1.5 },
        evidence: { RESULT: 2 },
        mismatch: { derived: { records: 2 } },
    });
});

Deno.test("dataforb2b#search/people: an empty search settles zero", async () => {
    const result = await search("search-empty.json", {
        filters: FILTERS,
        count: 25,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, {});
    assertEquals((result.output as Record<string, unknown>).total, 0);
});

Deno.test("dataforb2b#search/people: 402 is data, zero usage", async () => {
    const result = await search("insufficient-credits.json", {
        filters: FILTERS,
        count: 25,
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("dataforb2b#search/people: estimate is one record per requested result", async () => {
    const unit = await testSealedUnit(ID);
    const estimate = await estimateEndpoint(unit, {
        body: { filters: FILTERS, count: 10 },
    });
    assertEquals(estimate.credits, { records: 10 });
});

Deno.test("dataforb2b#search/people: count, ranking options and filter grammar are gated", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}synthetic-search-people.json`);
    const unknownOperator = { column: "skill", type: "~", value: "Go" };
    const rejected: Json[] = [
        { filters: FILTERS },
        { filters: FILTERS, count: 0 },
        { filters: FILTERS, count: 5001 },
        { filters: FILTERS, count: 1, max_per_company: 26 },
        { filters: FILTERS, count: 1, rank_query: "x".repeat(4001) },
        { filters: { op: "xor", conditions: FILTERS.conditions }, count: 1 },
        { filters: { op: "and", conditions: [unknownOperator] }, count: 1 },
        // the grammar holds below the first level
        {
            filters: {
                op: "and",
                conditions: [{
                    op: "or",
                    conditions: [{ op: "not", conditions: [unknownOperator] }],
                }],
            },
            count: 1,
        },
    ];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body).slice(0, 200),
        );
    }
});

Deno.test("dataforb2b#search/people: nested groups, negations and radius pass the gate", async () => {
    const result = await search("synthetic-search-people.json", {
        filters: {
            op: "and",
            conditions: [
                {
                    column: "profile_location_radius",
                    type: "=",
                    value: "Lyon",
                    value2: 50,
                },
                {
                    column: "current_company_hiring_for",
                    type: "in",
                    value: ["SDR"],
                },
                { column: "skill", type: "not_like", value: "php" },
                {
                    op: "or",
                    conditions: [
                        { column: "skill", type: "=", value: "Go" },
                        {
                            op: "not",
                            conditions: [
                                {
                                    column: "current_company_technology",
                                    type: "in",
                                    value: ["Salesforce", "HubSpot"],
                                },
                            ],
                        },
                    ],
                },
            ],
        },
        count: 5000,
        rank_query: "backend engineer, distributed systems",
        max_per_company: 3,
    });
    assertEquals(result.isProviderError, false);
});

Deno.test({
    name: "dataforb2b#search/people live (gated on DATAFORB2B_API_KEY)",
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
