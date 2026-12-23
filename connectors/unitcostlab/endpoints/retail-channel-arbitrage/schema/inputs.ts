import { z } from "zod";

export const zBody = z.strictObject({
    "upc_or_model": z.string().min(4).max(500).describe(
        "One UPC/GTIN including check digit, exact alphanumeric model (e.g. fx-991CW), or official Amazon product URL. US retail only.",
    ),
    "hts_code": z.string().regex(new RegExp("^\\d{4}(?:\\.?\\d{2}){3}$", "u"))
        .describe(
            "Optional 10-digit US HTS for a China-origin scenario. Otherwise only unique local product hints qualify.",
        ).optional(),
    "quantity": z.number().int().min(1).max(100000).optional().describe(
        "Number of individual items to import for 1688 tiers and US customs fees. Defaults to 500.",
    ),
    "freight_usd": z.number().min(0).max(5000000).describe(
        "Total ocean LCL freight in USD for the order. Required for a conditional FOB ceiling.",
    ).optional(),
    "target_margin_pct": z.number().min(0).max(65).optional().describe(
        "Target contribution as a percentage of the lowest matched unit ask. Defaults to 25%.",
    ),
    "selling_fee_pct": z.number().min(0).max(34).optional().describe(
        "Selling and payment fees as a percentage of revenue. Defaults to 15%.",
    ),
    "fulfillment_per_unit_usd": z.number().min(0).max(100000).optional()
        .describe(
            "USD fulfillment and other non-import costs per unit. Defaults to zero, so omitted costs reduce headroom.",
        ),
    "alibaba_1688_url": z.string().max(80).regex(
        new RegExp(
            "^https:\\/\\/(?:detail|m)\\.1688\\.com\\/offer\\/(\\d{6,20})\\.html$",
            "u",
        ),
    ).describe(
        "Optional canonical https://detail.1688.com/offer/123456789.html product URL without query or fragment.",
    ).optional(),
});
