import { z } from "zod";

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
    hts_code: z.string().min(6).max(16).regex(/^[0-9.\-\s]+$/).optional()
        .describe(
            "USITC HTSUS code containing 6, 8, or 10 digits (e.g. " +
                "'9503.00.0073') for instant deterministic calculation. " +
                "Provide hts_code, product_description, or both.",
        ),
    product_description: z.string().min(5).max(400).optional().describe(
        "Plain-English product description (5-400 characters) for " +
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
            "'ocean_lcl', or 'ocean_fcl'. Ocean modes include CBP HMF.",
    ),
    freight_usd: z.number().min(0).max(5_000_000).nullable().optional()
        .describe(
            "Explicit total freight cost in USD. Omit or pass null to " +
                "estimate benchmark freight from carton weight/dimensions.",
        ),
    unit_weight_kg: z.number().gt(0).max(10_000).optional().describe(
        "Gross weight per unit in kilograms (>0, max 10,000).",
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
        "Optional product material or hazard flags (up to 8) triggering " +
            "Section 232 duties and CBP PGA checks (CPSC/FDA/FCC/USDA).",
    ),
    include_cpsc_recalls: z.boolean().optional().describe(
        "Whether to query live US CPSC recall counts and top hazards " +
            "(default true).",
    ),
});
