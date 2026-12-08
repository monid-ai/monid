import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("quantral#companies/score happy (synthetic): flat $0.01 per call", async () => {
    const unit = await testSealedUnit("quantral#companies/score");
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
    assertEquals(typeof output.ticker, "string");
});

Deno.test("quantral#companies/score unknown ticker: the 404 is data and settles at zero", async () => {
    const unit = await testSealedUnit("quantral#companies/score");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-unknown-ticker.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { pathParams: { ticker: "ZZZZZZ" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test({
    name: "quantral#companies/score live (gated on QUANTRAL_API_KEY)",
    ignore: liveSkip("quantral"),
    fn: async () => {
        const unit = await testSealedUnit("quantral#companies/score");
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
