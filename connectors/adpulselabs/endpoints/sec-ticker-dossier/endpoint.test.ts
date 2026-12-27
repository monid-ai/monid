import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "adpulselabs#sec/ticker/{symbol}";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy (recorded): flat $0.0005 PER_CALL`, async () => {
    const unit = await testSealedUnit(ID);
    const input = { pathParams: { symbol: "NVDA" } };
    assertEquals(await estimateEndpoint(unit, input), {
        credits: { default: 0.0005 },
        evidence: { CALL: 1 },
    });
    const result = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: await loadFixture(`${chains}sec-ticker-dossier-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.0005 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    const company = output.company as Record<string, unknown>;
    assertEquals(company.ticker, "NVDA");
    assertEquals(company.cik, "0001045810");
    assert("latestFinancials" in output);
    assert(Array.isArray(output.recentEvents));
    assertEquals(output.recentEvents.length, 2);
    assert(Array.isArray(output.recentInsiderTrades));
    assertEquals(output.recentInsiderTrades.length, 2);
});

Deno.test(`${ID} provider error (recorded 401): free, raw body passes through`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { symbol: "NVDA" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}unauthorized-ticker.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { error: "unauthorized" });
});

Deno.test(`${ID} schema gate: valid ticker/CIK required, no query params`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}unauthorized-ticker.json`);
    for (const badSymbol of ["", ".", "..", "NV DA", "../admin", "a/b"]) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { pathParams: { symbol: badSymbol } },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    pathParams: { symbol: "NVDA" },
                    queryParams: { debug: "1" },
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: { pathParams: { symbol: "BRK-B" } },
        mode: "replay",
        fixture,
    });
    await assertInputAccepted({
        unit,
        input: { pathParams: { symbol: "0001045810" } },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live (gated on ADPULSELABS_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("adpulselabs"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { pathParams: { symbol: "NVDA" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // Assert usage shape only; exact rates are covered in replay/estimate tests.
        assertEquals(result.usage.evidence, { CALL: 1 });
        assertEquals(typeof result.usage.credits.default, "number");
        const output = result.output as Record<string, unknown>;
        const company = output.company as Record<string, unknown>;
        assertEquals(company.ticker, "NVDA");
        assert("latestFinancials" in output);
    },
});
