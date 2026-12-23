import { z } from "zod";

export const zBody = z.strictObject({
    "domain": z.string().regex(new RegExp("^[a-z0-9.-]+\\.[a-z]{2,}$", "u"))
        .describe(
            'Target website root domain to benchmark Ahrefs Domain Rating against keyword difficulty (e.g. "linear.app").',
        ),
    "keywords": z.array(z.string().min(2).max(80)).min(1).max(3).describe(
        "1 to 3 commercial or editorial seed keywords to audit for Ahrefs KD/volume, Google AI Overview cannibalization and Trends momentum.",
    ),
    "country": z.string().regex(new RegExp("^[a-z]{2}$", "u")).optional()
        .describe(
            'Two-letter lowercase ISO country code for Ahrefs, Google AI Overview and Trends (default "us").',
        ),
});
