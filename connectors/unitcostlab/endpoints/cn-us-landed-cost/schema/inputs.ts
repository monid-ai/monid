import { z } from "zod";

// Ajv rejects valid decimals such as 640.29 with multipleOf: 0.01.
// The provider checks exact hundredths before calculating or charging.
const freight = z.number().min(0).max(5_000_000)
    .describe("USD for this shipment, at most two decimals.").optional();
const percentage = z.number().min(0).max(99.99)
    .describe("Percentage of sales, at most two decimals.").optional();

export const zCartonDimensions = z.strictObject({
    length: z.number().gt(0).max(1500).describe(
        "Outer carton length in centimeters (>0, max 1500).",
    ),
    width: z.number().gt(0).max(1500).describe(
        "Outer carton width in centimeters (>0, max 1500).",
    ),
    height: z.number().gt(0).max(1500).describe(
        "Outer carton height in centimeters (>0, max 1500).",
    ),
});

/**
 * POST /v1/cn-us-landed-cost request body. Pure JSON-Schema-representable
 * Zod 4 schema (cross-field requirement that at least one of `hts_code` or
 * `product_description` be provided is documented in endpoint `meta.notes`).
 */
export const zCnUsLandedCostBody = z.strictObject({
    hts_code: z.string().min(6).max(16).regex(/^\d{4}(?:[.\s-]?\d{2}){1,3}$/)
        .optional()
        .describe(
            "USITC HTSUS code containing 6, 8, or 10 digits (e.g. " +
                "'9503.00.0073') for instant deterministic calculation. " +
                "Provide hts_code, product_description, or both.",
        ),
    product_description: z.string().min(2).max(400).optional().describe(
        "English (5+ characters) or Chinese sourcing terms (2+), up to 400 characters for " +
            "USITC HTSUS lookup when hts_code is omitted.",
    ),
    origin_country: z.enum(["CN", "HK"]).optional().describe(
        "Origin country code: 'CN' (China, default) or 'HK' (Hong Kong).",
    ),
    destination_country: z.enum(["US"]).optional().describe(
        "Destination country code: 'US' (United States, default).",
    ),
    unit_fob_usd: z.number().gt(0).max(1_000_000).describe(
        "Unit FOB customs value in US dollars (>0, max 1,000,000).",
    ),
    quantity: z.number().int().min(1).max(10_000_000).describe(
        "Shipment unit quantity (integer 1 to 10,000,000).",
    ),
    shipping_mode: z.enum([
        "express_air",
        "air_freight",
        "ocean_lcl",
        "ocean_fcl",
    ]).optional().describe(
        "Freight mode: 'express_air' (default), 'air_freight', " +
            "'ocean_lcl', or 'ocean_fcl'. Includes HMF when applicable.",
    ),
    freight_usd: z.number().min(0).max(5_000_000).nullable().optional()
        .describe(
            "Explicit total freight cost in USD. Omit or pass null to " +
                "estimate benchmark freight from carton weight/dimensions.",
        ),
    freight_quotes_usd: z.strictObject({
        express_air: freight,
        air_freight: freight,
        ocean_lcl: freight,
        ocean_fcl: freight,
    }).optional().describe(
        "Compare 2–4 carrier totals including shipping_mode. Omit freight_usd.",
    ),
    unit_weight_kg: z.number().gt(0).max(10_000).optional().describe(
        "Gross weight per unit in kilograms (>0, max 10,000).",
    ),
    net_weight_kg: z.number().gt(0).max(1e11).optional().describe(
        "Total net shipment weight in kg, excluding packaging for per-kg duty.",
    ),
    metal_weight_pct: z.number().min(0).max(100).optional().describe(
        "Applicable metals combined as a percentage of article weight, note 16(c).",
    ),
    informational_material: z.boolean().optional().describe(
        "Chapter 49 only. Confirm informational material eligibility under 9903.05.92.",
    ),
    other_costs_usd: z.number().min(0).max(5_000_000).optional().describe(
        "Other non-dutiable shipment costs outside freight.",
    ),
    compare_shipping: z.boolean().optional().describe(
        "Compare four landed totals using unit_weight_kg, carton_cm and units_per_carton.",
    ),
    pricing: z.strictObject({
        sale_price_usd: z.number().min(0.01).max(1_000_000)
            .describe(
                "Selling price in USD per sold unit, at most two decimals.",
            )
            .optional(),
        selling_fee_pct: percentage,
        target_margin_pct: percentage,
        fulfillment_per_unit_usd: z.number().min(0).max(1_000_000)
            .describe("Fulfillment in USD per sold unit, at most two decimals.")
            .optional(),
        sellable_units: z.number().int().min(1).max(10_000_000).optional(),
    }).optional().describe(
        "Calculate target price and contribution. Fees plus target must be below 100%.",
    ),
    etd_date: z.iso.date().optional().describe(
        "Departure date for transit alerts.",
    ),
    entry_date: z.iso.date().optional().describe(
        "Expected US entry date for transit alerts.",
    ),
    include_trade_remedy_radar: z.boolean().optional().describe(
        "Screen AD/CVD and UFLPA scope. Deposits are excluded from the quote.",
    ),
    supplier_name: z.string().min(2).max(200).optional().describe(
        "Company name for supplier screening.",
    ),
    transshipment_country: z.string().regex(/^[A-Z]{2}$/).optional().describe(
        "Two-letter country code for routing alerts only.",
    ),
    carton_cm: zCartonDimensions.optional().describe(
        "Outer shipping carton dimensions in centimeters for volumetric " +
            "weight calculation.",
    ),
    units_per_carton: z.number().int().min(1).max(100_000).optional().describe(
        "Number of product units packed per outer carton (1 to 100,000).",
    ),
    target_audience: z.enum([
        "general",
        "children_under_12",
        "adult_collectible_14plus",
    ]).optional().describe(
        "Target buyer segment for CPSC compliance evaluation: 'general' " +
            "(default), 'children_under_12', or 'adult_collectible_14plus'.",
    ),
    material_flags: z.array(
        z.enum([
            "steel",
            "aluminum",
            "lithium_battery",
            "button_battery",
            "wireless_rf",
            "food_contact",
            "cosmetic_skin",
            "wood_plant",
        ]),
    ).max(8).optional().describe(
        "Optional product material or hazard flags for PGA screening. " +
            "Metal duties depend on HTS scope and metal_weight_pct.",
    ),
    include_cpsc_recalls: z.boolean().optional().describe(
        "Whether to query live US CPSC recall counts and top hazards " +
            "(default true).",
    ),
});
