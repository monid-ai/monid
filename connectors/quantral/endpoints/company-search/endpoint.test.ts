import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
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
    const output = result.output as Record<string, unknown>;
    assert(Array.isArray(output.results) && output.results.length > 0);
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
        assertEquals(result.usage, { credits: {}, evidence: {} });
    },
});
