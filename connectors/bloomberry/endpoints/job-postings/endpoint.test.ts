import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "bloomberry#signals/jobs.json";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): 0.2 credits per posting; arrays go ';'-separated`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: {
            queryParams: {
                keyword: "Snowflake",
                // ARRAY in the schema — joined to "US;GB" on the wire
                countries: ["US", "GB"],
                active_only: true,
                limit: 2,
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.4 },
        evidence: { RESULT: 2 },
    });
    const output = result.output as { jobs: { title: string }[] };
    assertEquals(output.jobs.length, 2);
    assertEquals(typeof output.jobs[0].title, "string");
});

Deno.test(`${ID} count (recorded): limit 0 with facets returns totals and bills nothing`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}count.json`);
    const result = await runEndpoint({
        unit,
        input: {
            queryParams: {
                keyword: "Snowflake",
                limit: 0,
                show_facets: true,
                facet_on: "company_domain",
                begin_date: "2026-09-01",
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    const output = result.output as {
        pagination: { total_items: number };
    };
    assertEquals(typeof output.pagination.total_items, "number");
});

Deno.test(`${ID} estimate: the page size is the promise; 20 when omitted`, async () => {
    const unit = await testSealedUnit(ID);
    const est = await estimateEndpoint(unit, {
        queryParams: { keyword: "Snowflake", limit: 5 },
    });
    assertEquals(est.evidence, { RESULT: 5 });
    const def = await estimateEndpoint(unit, {
        queryParams: { keyword: "Snowflake" },
    });
    assertEquals(def.evidence, { RESULT: 20 });
});

Deno.test(`${ID}: limit above 20 is rejected; the 20 twin passes`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                queryParams: { keyword: "Snowflake", limit: 21 },
            }),
        Error,
        "INVALID_INPUT",
    );
    assertEquals(
        (await estimateEndpoint(unit, {
            queryParams: { keyword: "Snowflake", limit: 20 },
        })).evidence,
        { RESULT: 20 },
    );
});

Deno.test(`${ID}: no keyword, title or domain is rejected; the keyword twin passes`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () => estimateEndpoint(unit, { queryParams: { limit: 0 } }),
        Error,
        "INVALID_INPUT",
    );
    assertEquals(
        (await estimateEndpoint(unit, {
            queryParams: { keyword: "Snowflake", limit: 0 },
        })).evidence,
        { RESULT: 0 },
    );
});

Deno.test(`${ID} provider error (recorded 401): zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}provider-error.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { keyword: "Snowflake", limit: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test({
    name:
        `${ID} live (gated on BLOOMBERRY_CREDENTIALS_API_KEY; spends up to 0.2 credits)`,
    ignore: liveSkip("bloomberry"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { keyword: "Snowflake", limit: 1 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(Object.keys(result.usage.evidence), ["RESULT"]);
    },
});
