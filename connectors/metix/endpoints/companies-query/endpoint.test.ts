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
const where = {
    all: [{ field: "linkedin_followers", gte: 30000000 }],
} as Json;

Deno.test("metix#v1/companies/query happy (recorded): 3 IDs, EXACT total, last page", async () => {
    const unit = await testSealedUnit("metix#v1/companies/query");
    const fixture = await loadFixture(
        `${fixturesDir}recorded-companies-query-ok.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { where, size: 5 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // ceil(3 / 25) = 1
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 3 },
    });
    // The envelope reaches the caller exactly as Metix sent it.
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("metix#v1/companies/query provider error (401): zero usage", async () => {
    const unit = await testSealedUnit("metix#v1/companies/query");
    const fixture = await loadFixture(
        `${fixturesDir}recorded-unauthorized.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { where, size: 5 } },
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

Deno.test("metix#v1/companies/query: the schema gate", async () => {
    const unit = await testSealedUnit("metix#v1/companies/query");
    const fixture = await loadFixture(
        `${fixturesDir}recorded-companies-query-ok.json`,
    );
    const rejected: Json[] = [
        {},
        { where },
        { where, size: 0 },
        { where, size: 10001 },
        { where, size: 1, sizee: 1 },
        { size: 1 },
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
    const ok = await runEndpoint({
        unit,
        input: { body: { where, size: 5 } },
        mode: "replay",
        fixture,
    });
    assertEquals(ok.isProviderError, false);
});

Deno.test("metix#v1/companies/query estimate: blocks of 25", async () => {
    const unit = await testSealedUnit("metix#v1/companies/query");
    for (const [size, credits] of [[1, 1], [25, 1], [26, 2], [10000, 400]]) {
        assertEquals(
            await estimateEndpoint(unit, { body: { where, size } }),
            { credits: { default: credits }, evidence: { RESULT: size } },
        );
    }
});

Deno.test({
    name: "metix#v1/companies/query live (gated on METIX_CREDENTIALS_API_KEY)",
    ignore: liveSkip("metix"),
    fn: async () => {
        const unit = await testSealedUnit("metix#v1/companies/query");
        const result = await runEndpoint({
            unit,
            input: { body: { where, size: 5 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(Object.keys(result.usage.evidence), ["RESULT"]);
        const data = (result.output as Record<string, Json>).data as Record<
            string,
            Json
        >;
        assertEquals(Array.isArray(data.company_ids), true);
    },
});
