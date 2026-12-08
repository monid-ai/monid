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

Deno.test("quantral#companies/search happy (synthetic): free, zero usage", async () => {
    const unit = await testSealedUnit("quantral#companies/search");
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { query: "nvidia" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // whole-output equality: the body passes through untouched, no
    // billing fields added or left behind
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("quantral#companies/search: schema gate, empty query rejected, one character accepted", async () => {
    const unit = await testSealedUnit("quantral#companies/search");
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { queryParams: { query: "" } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    // the near-twin clears validation: the pure estimate runs on it
    assertEquals(
        await estimateEndpoint(unit, { queryParams: { query: "n" } }),
        { credits: {}, evidence: {} },
    );
});

Deno.test("quantral#companies/search provider error (synthetic 401): zero usage", async () => {
    const unit = await testSealedUnit("quantral#companies/search");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { queryParams: { query: "nvidia" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test({
    name: "quantral#companies/search live (gated on QUANTRAL_API_KEY)",
    ignore: liveSkip("quantral"),
    fn: async () => {
        const unit = await testSealedUnit("quantral#companies/search");
        const result = await runEndpoint({
            unit,
            input: { queryParams: { query: "nvidia" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, unknown>;
        const results = output.results as Record<string, unknown>[];
        assert(Array.isArray(results) && results.length > 0);
        assertEquals(typeof results[0].ticker, "string");
        assertEquals(typeof results[0].name, "string");
    },
});
