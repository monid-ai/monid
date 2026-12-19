import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));

const HAPPY_BODY: Record<string, Json> = {
    hts_code: "9503.00.0073",
    origin_country: "CN",
    destination_country: "US",
    unit_fob_usd: 2.4,
    quantity: 500,
    shipping_mode: "express_air",
    unit_weight_kg: 0.08,
    carton_cm: { length: 50, width: 40, height: 30 },
    units_per_carton: 100,
    target_audience: "adult_collectible_14plus",
    include_cpsc_recalls: true,
};

Deno.test("unitcostlab#v1/cn-us-landed-cost happy (recorded): $0.12 flat call; returns duty, MPF, logistics, and compliance", async () => {
    const unit = await testSealedUnit("unitcostlab#v1/cn-us-landed-cost");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: HAPPY_BODY },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.12 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    const classification = output.classification as Record<string, unknown>;
    const dutyStack = output.duty_stack as Record<string, unknown>;
    const summary = output.landed_cost_summary as Record<string, unknown>;
    const compliance = output.compliance_red_flags as Record<string, unknown>;
    assertEquals(classification.hts_code, "9503.00.00.73");
    assertEquals(dutyStack.effective_total_duty_pct, 12.5);
    assertEquals(dutyStack.ieepa_status, "TERMINATED_2026_02_20");
    assertEquals(summary.total_landed_cost_usd, 1918.33);
    assertEquals(compliance.risk_level, "HIGH");
});

Deno.test("unitcostlab carrier quotes: decimal prices survive compilation and one flat charge", async () => {
    const unit = await testSealedUnit("unitcostlab#v1/cn-us-landed-cost");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-carrier-quotes.json`,
    );
    const body = fixture.calls[0].req.body;
    const result = await runEndpoint({
        unit,
        input: { body },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.12 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    const routes = output.shipping_comparison as Record<string, unknown>;
    assertEquals(routes.lowest_mode, "air_freight");
    assertEquals(routes.saving_usd, 109.78);
    assertEquals(routes.lowest_margin_pct, 52.3075);
    assertEquals(routes.lowest_max_unit_fob_usd, 6.2);
    assertEquals(routes.landed_usd, {
        express_air: 2284.65,
        air_freight: 2174.87,
        ocean_lcl: 2175.58,
    });
});

Deno.test("unitcostlab inherits its error handler from the provider", async () => {
    const bundle = await testBundle();
    const doc = bundle.endpoints["unitcostlab#v1/cn-us-landed-cost"];
    const key = doc.output.fromError?.$fn.key;
    assert(key);
    assertEquals(
        bundle.fnTable[key].provenance,
        "connectors/unitcostlab/provider.ts#output.fromError",
    );
});

Deno.test("unitcostlab#v1/cn-us-landed-cost provider error (recorded 401): digested error, zero usage", async () => {
    const unit = await testSealedUnit("unitcostlab#v1/cn-us-landed-cost");
    const fixture = await loadFixture(`${fixturesDir}provider-error-401.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                hts_code: "9503.00.0073",
                unit_fob_usd: 2.4,
                quantity: 500,
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "INVALID_API_KEY",
        error_code: "INVALID_API_KEY",
        raw: { error: "INVALID_API_KEY" },
    });
});

Deno.test("unitcostlab#v1/cn-us-landed-cost provider error (recorded 400): digested validation issue, zero usage", async () => {
    const unit = await testSealedUnit("unitcostlab#v1/cn-us-landed-cost");
    const fixture = await loadFixture(`${fixturesDir}provider-error-400.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                unit_fob_usd: 2.4,
                quantity: 500,
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Provide at least one of hts_code or product_description",
        error_code: "VALIDATION_ERROR",
        raw: {
            error: "VALIDATION_ERROR",
            issues: [
                {
                    path: "hts_code",
                    message:
                        "Provide at least one of hts_code or product_description",
                },
            ],
        },
    });
});

Deno.test("unitcostlab#v1/cn-us-landed-cost input validation: required fields, corridor, bounds, and strict keys enforced", async () => {
    const unit = await testSealedUnit("unitcostlab#v1/cn-us-landed-cost");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    for (
        const hts_code of [
            "950300",
            "9503-00-00",
            "9503 00 00 73",
            "9503.00.0073",
        ]
    ) {
        await assertInputAccepted({
            unit,
            input: { body: { ...HAPPY_BODY, hts_code } },
            mode: "replay",
        });
    }
    const rejected: Json[] = [
        {},
        { ...HAPPY_BODY, hts_code: "......" },
        { ...HAPPY_BODY, hts_code: "9503.00.0" },
        { ...HAPPY_BODY, hts_code: "9503....00" },
        { ...HAPPY_BODY, pricing: { sale_price_usd: -1 } },
        { ...HAPPY_BODY, pricing: { target_margin_pct: 100 } },
        { ...HAPPY_BODY, freight_quotes_usd: { air_freight: -1 } },
        { hts_code: "9503.00.0073", quantity: 500 },
        { hts_code: "9503.00.0073", unit_fob_usd: 0, quantity: 500 },
        { hts_code: "9503.00.0073", unit_fob_usd: 2.4, quantity: 0 },
        {
            hts_code: "9503.00.0073",
            origin_country: "VN",
            unit_fob_usd: 2.4,
            quantity: 500,
        },
        {
            hts_code: "9503.00.0073",
            destination_country: "CA",
            unit_fob_usd: 2.4,
            quantity: 500,
        },
        {
            hts_code: "9503.00.0073",
            unit_fob_usd: 2.4,
            quantity: 500,
            unknown_key: true,
        },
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
});

Deno.test({
    name:
        "unitcostlab#v1/cn-us-landed-cost live (gated on UNITCOSTLAB_API_KEY)",
    ignore: liveSkip("unitcostlab"),
    fn: async () => {
        const unit = await testSealedUnit("unitcostlab#v1/cn-us-landed-cost");
        const result = await runEndpoint({
            unit,
            input: { body: HAPPY_BODY },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(Object.keys(result.usage.evidence), ["CALL"]);
        assertEquals(typeof result.usage.credits.default, "number");
        const output = result.output as Record<string, unknown>;
        assert(
            typeof output.landed_cost_summary === "object" &&
                output.landed_cost_summary !== null,
            "landed_cost_summary present",
        );
    },
});
