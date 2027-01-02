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

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ids = ["tlWb9-XH_HCHzeOUicnn0w", "NS8uGwIEo9Lf-UmJOv3L8w"];

Deno.test("metix#entity/v1/companies/detail-by-id happy (recorded): found is a COUNT", async () => {
    const unit = await testSealedUnit("metix#entity/v1/companies/detail-by-id");
    const fixture = await loadFixture(
        `${fixturesDir}recorded-companies-detail-ok.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { company_ids: ids } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // Two IDs requested and both found, which is what the recorded
    // fixture carries: ceil(2 / 5) = 1, a whole block for a partial
    // one, which is the published block rate.
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 2 },
    });
    // The envelope reaches the caller exactly as Metix sent it.
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("metix#entity/v1/companies/detail-by-id provider error (401): zero usage", async () => {
    const unit = await testSealedUnit("metix#entity/v1/companies/detail-by-id");
    const fixture = await loadFixture(
        `${fixturesDir}recorded-unauthorized.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { company_ids: ids } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // One operator key serves every caller, so a problem with that key is
    // not the caller's to read about.
    assertEquals(result.output, {
        code: "provider_unavailable",
        message: "Service temporarily unavailable. Retry later.",
    });
});

Deno.test("metix#entity/v1/companies/detail-by-id: the schema gate — 1 to 100 IDs", async () => {
    const unit = await testSealedUnit("metix#entity/v1/companies/detail-by-id");
    const fixture = await loadFixture(
        `${fixturesDir}recorded-companies-detail-ok.json`,
    );
    const rejected: Json[] = [
        {},
        { company_ids: [] },
        { company_ids: Array(101).fill("x") },
        { company_ids: "one-id-not-a-list" },
        { company_ids: [1, 2] },
        // Strict: Metix ignores a misspelled key and bills the whole record.
        { company_ids: ids, _sourc: ["name"] },
        { profile_ids: ids },
    ];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body).slice(0, 120),
        );
    }
    const passing: Json[] = [
        { company_ids: ["x"] },
        { company_ids: Array(100).fill("x") },
        { company_ids: ids, _source: false },
        { company_ids: ids, _source: null },
        // The vendor's own alias for `_source`.
        { company_ids: ids, source: ["name"] },
    ];
    for (const body of passing) {
        const ok = await runEndpoint({
            unit,
            input: { body },
            mode: "replay",
            fixture,
        });
        assertEquals(
            ok.isProviderError,
            false,
            JSON.stringify(body).slice(0, 80),
        );
    }
});

Deno.test("metix#entity/v1/companies/detail-by-id invalid id (recorded 400): zero usage", async () => {
    const unit = await testSealedUnit("metix#entity/v1/companies/detail-by-id");
    const fixture = await loadFixture(
        `${fixturesDir}recorded-invalid-id.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { company_ids: ["aNiDtHiSaPiNeVeRiSsUeD"] } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // An ID this API did not issue is REFUSED, not reported as not found,
    // and the message names the offending index. Verified live: a company
    // ID sent to the jobs read answers the same 400 and settles zero.
    assertEquals(result.output, {
        code: "invalid_id",
        message: "job_ids[5] is not a job ID from this API. Send an ID that " +
            "POST /v1/jobs/query returned, unchanged.",
        docs_url: "https://platform.metix.ai/docs/reference/errors#invalid-ids",
    });
});

Deno.test("metix#entity/v1/companies/detail-by-id estimate: every requested ID, in blocks of 5", async () => {
    const unit = await testSealedUnit("metix#entity/v1/companies/detail-by-id");
    for (const [count, credits] of [[1, 1], [5, 1], [6, 2], [100, 20]]) {
        assertEquals(
            await estimateEndpoint(unit, {
                body: { company_ids: Array(count).fill("x") },
            }),
            { credits: { default: credits }, evidence: { RESULT: count } },
        );
    }
});

Deno.test({
    name:
        "metix#entity/v1/companies/detail-by-id live (gated on METIX_CREDENTIALS_API_KEY)",
    ignore: liveSkip("metix"),
    fn: async () => {
        // A read needs IDs a search returned, so search first.
        const searchUnit = await testSealedUnit("metix#v1/companies/query");
        const found = await runEndpoint({
            unit: searchUnit,
            input: {
                body: {
                    where: { all: [{ field: "name", exists: true }] } as Json,
                    size: 2,
                },
            },
            mode: "live",
        });
        assertEquals(found.isProviderError, false);
        const searchData = (found.output as Record<string, Json>)
            .data as Record<string, Json>;
        const liveIds = searchData.company_ids as string[];
        assertEquals(liveIds.length > 0, true);

        const unit = await testSealedUnit(
            "metix#entity/v1/companies/detail-by-id",
        );
        const result = await runEndpoint({
            unit,
            input: { body: { company_ids: liveIds } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const data = (result.output as Record<string, Json>).data as Record<
            string,
            Json
        >;
        assertEquals(typeof data.found, "number");
        assertEquals(result.usage.evidence.RESULT, data.found);
    },
});
