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
    // whole-output equality: the body passes through untouched, no
    // billing fields added or left behind
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("quantral#companies/score: schema gate, empty ticker rejected, one character accepted", async () => {
    const unit = await testSealedUnit("quantral#companies/score");
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { pathParams: { ticker: "" } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    // the near-twin clears validation: the pure estimate runs on it
    assertEquals(
        await estimateEndpoint(unit, { pathParams: { ticker: "N" } }),
        {
            credits: { default: 0.01 },
            evidence: { CALL: 1 },
        },
    );
});

Deno.test("quantral#companies/score provider error (synthetic 401): zero usage", async () => {
    const unit = await testSealedUnit("quantral#companies/score");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { pathParams: { ticker: "NVDA" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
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
        const output = result.output as Record<string, unknown>;
        assertEquals(output.ticker, "NVDA");
        assertEquals(typeof output.name, "string");
        assert("score24h" in output && "score7d" in output);
    },
});
