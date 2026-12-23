import { z } from "zod";

export const body = z.strictObject({
    "domain": z.string().regex(new RegExp("^[a-z0-9.-]+\\.[a-z]{2,}$", "u"))
        .describe(
            'Target B2B company root domain (e.g. "cloudflare.com", "linear.app").',
        ),
    "company_name": z.string().min(2).max(120).describe(
        "Optional display name to improve Apollo and Fundable entity matching.",
    ).optional(),
    "department": z.enum([
        "executive",
        "it",
        "finance",
        "management",
        "sales",
        "legal",
        "support",
        "hr",
        "marketing",
        "operations",
        "product",
        "procurement",
    ]).describe(
        "Optional Hunter.io department filter for decision-maker contact discovery.",
    ).optional(),
    "linkedin_profile_url": z.string().url().describe(
        "Optional personal LinkedIn profile URL (https://www.linkedin.com/in/...) to verify recent posting activity.",
    ).optional(),
});
