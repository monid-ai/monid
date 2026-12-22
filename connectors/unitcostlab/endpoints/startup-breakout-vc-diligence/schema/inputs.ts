import { z } from "zod";

export const zBody = z.strictObject({
    "domain": z.string().regex(new RegExp("^[a-z0-9.-]+\\.[a-z]{2,}$", "u"))
        .describe(
            'Startup primary web domain for breakout growth signals, SimilarWeb and Fundable lookup (e.g. "supabase.com").',
        ),
    "company_name": z.string().min(2).max(100).describe(
        'Startup display name for LinkedIn job velocity and cross-source matching (e.g. "Supabase").',
    ),
    "yc_slug": z.string().min(2).max(80).describe(
        'Optional Y Combinator directory slug (e.g. "supabase", "posthog") to pull batch, founders & team size.',
    ).optional(),
    "wellfound_slug": z.string().min(2).max(80).describe(
        'Optional Wellfound company slug (e.g. "supabase") for startup stage & hiring badges.',
    ).optional(),
    "include_funding": z.boolean().optional().describe(
        "When true (default), also queries Fundable for total raised, investors and latest valuation.",
    ),
});
