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
            "CBP fees, and PGA compliance flags.",
        description: "Compute complete 2026 China or Hong Kong to United " +
            "States landed cost in one deterministic call. Returns " +
            "10-digit USITC HTSUS classification (with top alternatives), " +
            "stacked duty breakdown (MFN + Section 301 Lists 1-4A + July " +
            "2026 12.5% Section 301 Forced Labor heading 9903.05.31 + " +
            "Section 232, confirming IEEPA tariffs terminated Feb 2026), " +
            "CBP FY2027 MPF ($34.58-$670.86) and ocean HMF, volumetric " +
            "vs actual weight freight optimization hints, and mandatory " +
            "CBP PGA compliance flags (CPSC, FDA, FCC) with live US CPSC " +
            "recall counts. Pass hts_code for instant deterministic math " +
            "or product_description for USITC HTSUS lookup.",
        docsUrl: "https://api.unitcostlab.com/openapi.json",
        categories: ["government-data"],
        notes: [
            "$0.12 per successful HTTP 200 calculation. Validation (400), " +
            "authentication (401), and server errors are free.",
            "Supports origin_country CN or HK to destination_country US only.",
            "Provide at least one of hts_code (6, 8, or 10 digits) or " +
            "product_description (5-400 characters).",
        ],
    },
    request: { method: "POST", path: "/v1/cn-us-landed-cost" },
    input: {
        schema: { body: zCnUsLandedCostBody },
    },
});
