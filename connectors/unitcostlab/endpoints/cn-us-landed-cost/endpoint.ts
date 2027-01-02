import { defineEndpoint } from "@shared/core";
import { zCnUsLandedCostBody } from "./schema/inputs.ts";

/**
 * POST /v1/cn-us-landed-cost — deterministic China/Hong Kong to US total
 * landed-cost, stacked 2026 tariff, CBP FY2027 MPF/HMF, volumetric freight,
 * and CBP PGA compliance calculation.
 *
 * Inherits the provider's PER_CALL $0.12 billing model and Bearer auth.
 */
export default defineEndpoint({
    meta: {
        displayName: "CN/HK to US Landed Cost Calculator",
        summary:
            "Calculate 2026 China/HK to US landed cost, stacked tariffs, " +
            "CBP fees, freight choices, pricing limits and PGA warnings.",
        description: "Estimate US import costs using a dated USITC schedule " +
            "and CBP FY2027 fees. Combines HTS classification, MFN, Section " +
            "301 and 232 screening, freight, compliance and transit alerts. " +
            "Use freight_quotes_usd for carrier totals, compare_shipping for four benchmarks or pricing for " +
            "the minimum target price, contribution and maximum unit FOB.",
        docsUrl: "https://api.unitcostlab.com/openapi.json",
        categories: ["government-data"],
        notes: [
            "$0.12 per successful HTTP 200 calculation. Validation (400), " +
            "authentication (401), and server errors are free.",
            "Supports origin_country CN or HK to destination_country US only.",
            "Provide at least one of hts_code (6, 8, or 10 digits) or " +
            "product_description (English 5+ or Chinese 2+, maximum 400 characters).",
            "Use freight_usd for a single quote, including zero for free freight. " +
            "For 2–4 carrier quotes, include shipping_mode in freight_quotes_usd and omit freight_usd.",
            "The provider checks pricing and carrier quotes to two decimals before billing. " +
            "Selling fees plus target margin must be below 100%. Sellable units cannot exceed quantity.",
            "Pricing limits apply to the selected mode. Read shipping_comparison.lowest_mode " +
            "and lowest_max_unit_fob_usd for the cheapest alternative.",
            "Check meta.quote_status. Partial totals exclude freight. " +
            "Review inferred codes and special duty scope with a broker.",
        ],
    },
    request: { method: "POST", path: "/v1/cn-us-landed-cost" },
    input: {
        schema: { body: zCnUsLandedCostBody },
    },
});
