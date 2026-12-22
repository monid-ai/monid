import { z } from "zod";

export const zBody = z.strictObject({
    "handle": z.string().min(1).max(60).describe(
        'Creator TikTok username or handle (with or without leading "@", e.g. "mkbhd" or "@charlidamelio").',
    ),
    "quoted_fee_usd": z.number().gt(0).max(500000).describe(
        "Optional creator quoted sponsorship fee in USD to compute effective CPM and fair-rate savings.",
    ).optional(),
    "country": z.string().regex(new RegExp("^[A-Za-z]{2}$", "u")).optional()
        .describe(
            'Two-letter ISO country code for TikTok Shop creator commerce lookup (default "US").',
        ),
    "benchmark_cpm_usd": z.number().min(5).max(200).optional().describe(
        "Target fair CPM benchmark in USD per 1,000 median views used to anchor fair sponsorship fee (default 22).",
    ),
});
