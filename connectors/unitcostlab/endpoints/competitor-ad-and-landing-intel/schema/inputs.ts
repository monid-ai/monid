import { z } from "zod";

export const zBody = z.strictObject({
    "brand_or_domain": z.string().min(2).max(120).describe(
        'Competitor brand name or public domain to audit across live ad libraries (e.g. "ridge.com" or "Ridge Wallet").',
    ),
    "country": z.string().regex(new RegExp("^[A-Z]{2}$", "u")).optional()
        .describe(
            "Two-letter ISO country code for live ad library filtering (default: US).",
        ),
    "platforms": z.array(z.enum(["meta", "google", "tiktok"])).min(1).max(3)
        .optional().describe(
            'Ad libraries to query in parallel: meta, google, and/or tiktok (default: ["meta", "google"]).',
        ),
    "verify_landing_pages": z.boolean().optional().describe(
        "Set true to fetch up to 2 unique public ad landing pages and audit live price, stock, and promo drift.",
    ),
    "previous_report_id": z.string().min(6).max(64).describe(
        "Optional prior R03 report_id to compute delta changes in active ad volume and landing-page drift.",
    ).optional(),
    "compare_previous": z.boolean().describe(
        "When true, automatically compares against the latest cached R03 snapshot for this brand.",
    ).optional(),
}).describe(
    "Audit a competitor’s live Meta, Google & TikTok ads, extract winning hooks, and verify landing-page offer drift.",
);
