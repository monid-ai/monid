import { z } from "zod";

export const zBody = z.strictObject({
    "clutch_slug": z.string().min(2).max(100).describe(
        'Clutch agency profile slug (e.g. "simform", "bairesdev", "thoughtbot").',
    ),
    "domain": z.string().regex(new RegExp("^[a-z0-9.-]+\\.[a-z]{2,}$", "u"))
        .describe(
            'Agency primary website domain for Trustpilot, Ahrefs DR and RDAP registration-age checks (e.g. "simform.com").',
        ),
    "linkedin_url": z.string().url().describe(
        "Optional LinkedIn company URL to cross-check claimed headcount vs verified staff count.",
    ).optional(),
    "quoted_hourly_rate_usd": z.number().min(10).max(1500).describe(
        "Optional hourly rate quoted in the vendor proposal to test against Clutch published rate bands.",
    ).optional(),
});
