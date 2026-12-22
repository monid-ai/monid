import { z } from "zod";

export const zBody = z.strictObject({
    "vin": z.string().regex(new RegExp("^[A-HJ-NPR-Z0-9]{17}$", "u")).describe(
        '17-character Vehicle Identification Number (VIN), e.g. "5YJ3E1EA5PF512345".',
    ),
    "asking_price_usd": z.number().min(500).max(500000).describe(
        "Optional dealer asking price in USD to calculate markup vs CARFAX & Edmunds fair value.",
    ).optional(),
    "zip": z.string().regex(new RegExp("^\\d{5}$", "u")).describe(
        "Optional 5-digit US ZIP code to pull nearby Edmunds comparable listings and dealer distance.",
    ).optional(),
    "make": z.string().min(2).max(40).describe(
        'Optional vehicle make slug (e.g. "toyota", "honda", "tesla") when overriding VIN decode.',
    ).optional(),
    "model": z.string().min(1).max(60).describe(
        'Optional vehicle model slug (e.g. "camry", "civic", "model-3") for comparable search.',
    ).optional(),
    "year": z.number().int().min(1985).max(2028).describe(
        "Optional model year (e.g. 2023) to narrow Edmunds inventory comps and NHTSA recall checks.",
    ).optional(),
});
