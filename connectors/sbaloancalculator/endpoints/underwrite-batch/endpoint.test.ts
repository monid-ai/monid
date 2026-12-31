import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("sbaloancalculator#v1/underwrite-batch: compiled contract and flat $0.005 rate", async () => {
    const bundle = await testBundle();
    const doc = bundle.endpoints["sbaloancalculator#v1/underwrite-batch"];
    assertEquals(
        doc.request.url,
        "https://sbaloancalculator.org/api/v1/underwrite-batch",
    );
    assertEquals(doc.request.method, "POST");
    assertEquals(doc.usage.model.kind, "PER_CALL");
    if (doc.usage.model.kind === "PER_CALL") {
        assertEquals(doc.usage.model.consumes, {
            credit: "default",
            amount: 0.005,
        });
    }
    assertEquals(doc.usage.consolidate, undefined);
    const injectFn = bundle.fnTable[doc.auth.inject.$fn.key];
    assertEquals("src" in injectFn && injectFn.src, "({data})=>data.request");
});

Deno.test("sbaloancalculator#v1/underwrite-batch happy (synthetic): settles $0.005 per call", async () => {
    const unit = await testSealedUnit("sbaloancalculator#v1/underwrite-batch");
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                scenarios: [
                    {
                        id: "acq-7a-base",
                        label: "HVAC Acquisition 7(a) Base",
                        program: "7a",
                        loan_amount_usd: 450000,
                        term_years: 10,
                        annual_ebitda_usd: 115000,
                        finance_fee: true,
                        waiver_category: "none",
                    },
                    {
                        id: "cre-504-base",
                        label: "Warehouse Purchase 504 25-yr",
                        program: "504",
                        project_cost_usd: 1200000,
                        cdc_term_years: 25,
                        bank_rate_pct: 7.5,
                        bank_term_years: 25,
                        equity_pct: 10,
                        annual_ebitda_usd: 125000,
                    },
                ],
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.005 },
        evidence: { CALL: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("sbaloancalculator#v1/underwrite-batch 402 (recorded): unpaid challenge settles at zero", async () => {
    const unit = await testSealedUnit("sbaloancalculator#v1/underwrite-batch");
    const fixture = await loadFixture(`${fixturesDir}payment-required.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                scenarios: [
                    {
                        program: "7a",
                        loan_amount_usd: 450000,
                        term_years: 10,
                    },
                ],
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const out = result.output as Record<string, unknown>;
    assertEquals(out.code, "payment_required");
});

Deno.test("sbaloancalculator#v1/underwrite-batch 400 (synthetic): validation error settles at zero", async () => {
    const unit = await testSealedUnit("sbaloancalculator#v1/underwrite-batch");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-invalid-batch.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                scenarios: [
                    {
                        program: "7a",
                        loan_amount_usd: 450000,
                        term_years: 10,
                    },
                ],
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const out = result.output as Record<string, unknown>;
    assertEquals(out.code, "invalid_scenario");
});
