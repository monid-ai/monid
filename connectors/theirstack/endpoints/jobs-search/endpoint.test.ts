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
const ID = "theirstack#v1/jobs/search";
const SEARCH = {
    job_title_or: ["Data Engineer"],
    job_country_code_or: ["US"],
    posted_at_max_age_days: 7,
};

const run = async (fixture: string, body: Json) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });

Deno.test("theirstack#v1/jobs/search: a page of two jobs bills two credits", async () => {
    // The default page size (25) is asked for; two come back, two are billed.
    const result = await run("jobs-search.json", SEARCH);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { RESULT: 2 },
    });
    const output = result.output as { data: Record<string, unknown>[] };
    assertEquals(output.data.length, 2);
    assert(typeof output.data[0].job_title === "string");
    assert(typeof output.data[0].company_object === "object");
});

Deno.test("theirstack#v1/jobs/search: a search with no date, job or company filter is a zero-billed 422", async () => {
    const result = await run("missing-mandatory-filter.json", {
        job_title_or: ["Data Engineer"],
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.code, "E-024");
    assert(String(output.message).startsWith("Missing mandatory filter: "));
});

Deno.test("theirstack#v1/jobs/search: an account with no credits left is a zero-billed 402", async () => {
    const result = await run("no-credits-left.json", SEARCH);
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals((result.output as Record<string, unknown>).code, "E-019");
});

Deno.test("theirstack#v1/jobs/search estimate: the page size, 25 by default", async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        (await estimateEndpoint(unit, { body: SEARCH })).credits,
        { default: 25 },
    );
    assertEquals(
        (await estimateEndpoint(unit, { body: { ...SEARCH, limit: 500 } }))
            .credits,
        { default: 500 },
    );
});

Deno.test("theirstack#v1/jobs/search: the gate rejects limit 501 and the account's own filters, and passes a search", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}jobs-search.json`);
    const refused: Json[] = [
        { ...SEARCH, limit: 501 },
        { ...SEARCH, job_revealed: true },
        { ...SEARCH, company_list_id_or: [1] },
        { ...SEARCH, unknown_filter: 1 },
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
        input: { body: { ...SEARCH, limit: 500 } },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: "theirstack#v1/jobs/search live: one page of at most one job",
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
        const output = result.output as Record<string, unknown>;
        assert(Array.isArray(output.data));
        assert((output.data as unknown[]).length <= 1);
    },
});
