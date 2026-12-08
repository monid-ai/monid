import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("quantral#companies/signals happy (synthetic): flat $0.01 per call", async () => {
    const unit = await testSealedUnit("quantral#companies/signals");
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { ticker: "NVDA" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assert(Array.isArray(output.signals) && output.signals.length > 0);
});

Deno.test({
    name: "quantral#companies/signals live (gated on QUANTRAL_API_KEY)",
    ignore: liveSkip("quantral"),
    fn: async () => {
        const unit = await testSealedUnit("quantral#companies/signals");
        const result = await runEndpoint({
            unit,
            input: { pathParams: { ticker: "NVDA" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, {
            credits: { default: 0.01 },
            evidence: { CALL: 1 },
        });
    },
});
