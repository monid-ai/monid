import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "theirstack#v1/companies/search";
const SEARCH = {
    company_technology_slug_or: ["snowflake"],
    company_country_code_or: ["ES"],
};

const run = async (fixture: string, body: Json) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });

Deno.test("theirstack#v1/companies/search: a page of two companies bills six credits", async () => {
    const result = await run("companies-search.json", SEARCH);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 6 },
        evidence: { RESULT: 2 },
    });
    const output = result.output as { data: Record<string, unknown>[] };
    assertEquals(output.data.length, 2);
    assert(typeof output.data[0].domain === "string");
});

Deno.test("theirstack#v1/companies/search: an account with no credits left is a zero-billed 402", async () => {
    const result = await run("no-credits-left.json", SEARCH);
    assertEquals(result.httpStatus, 402);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("theirstack#v1/companies/search estimate: three credits a company on the page, 25 by default", async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        (await estimateEndpoint(unit, { body: SEARCH })).credits,
        { default: 75 },
    );
    assertEquals(
        (await estimateEndpoint(unit, { body: { ...SEARCH, limit: 2 } }))
            .credits,
        { default: 6 },
    );
});

Deno.test("theirstack#v1/companies/search: the gate rejects the account's own filters and limit 501, and passes job and tech filters", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}companies-search.json`);
    const refused: Json[] = [
        { ...SEARCH, limit: 501 },
        { ...SEARCH, revealed_company_data: false },
        { ...SEARCH, company_crm_status_or: ["customer"] },
        { ...SEARCH, job_filters: { job_revealed: true } },
    ];
    for (const body of refused) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertInputAccepted({
        unit,
        input: {
            body: {
                ...SEARCH,
                job_filters: {
                    job_title_or: ["Data Engineer"],
                    posted_at_max_age_days: 30,
                },
                tech_filters: { confidence_or: ["high"] },
                limit: 2,
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name:
        "theirstack#v1/companies/search live: one page of at most one company",
    ignore: liveSkip("theirstack"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { ...SEARCH, limit: 1 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        assert((result.output as { data: unknown[] }).data.length <= 1);
    },
});
