import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("quantral#signals/top happy (synthetic): flat $0.01 per call", async () => {
    const unit = await testSealedUnit("quantral#signals/top");
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { limit: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { CALL: 1 },
    });
    // whole-output equality: the body passes through untouched, no
    // billing fields added or left behind
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("quantral#signals/top: schema gate, limit 0 rejected, limit 1 accepted", async () => {
    const unit = await testSealedUnit("quantral#signals/top");
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { queryParams: { limit: 0 } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    // the near-twin clears validation: the pure estimate runs on it
    assertEquals(
        await estimateEndpoint(unit, { queryParams: { limit: 1 } }),
        {
            credits: { default: 0.01 },
            evidence: { CALL: 1 },
        },
    );
});

Deno.test("quantral#signals/top provider error (synthetic 401): zero usage", async () => {
    const unit = await testSealedUnit("quantral#signals/top");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { queryParams: { limit: 2 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test({
    name: "quantral#signals/top live (gated on QUANTRAL_API_KEY)",
    ignore: liveSkip("quantral"),
    fn: async () => {
        const unit = await testSealedUnit("quantral#signals/top");
        const result = await runEndpoint({
            unit,
            input: { queryParams: { limit: 2 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, unknown>;
        const companies = output.companies as Record<string, unknown>[];
        assert(Array.isArray(companies) && companies.length > 0);
        assertEquals(typeof companies[0].ticker, "string");
        assertEquals(typeof companies[0].score, "number");
    },
});
