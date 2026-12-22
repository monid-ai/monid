import { z } from "zod";

export const zBody = z.strictObject({
    "category_query": z.string().min(2).max(120).describe(
        'YouTube category or review search phrase to audit sponsor density (e.g. "best VPN review 2026").',
    ),
    "brand_name": z.string().min(2).max(80).describe(
        "Optional brand name to detect direct mentions inside video transcripts and audience comments.",
    ).optional(),
    "video_url": z.string().url().describe(
        "Optional specific YouTube video URL (https://www.youtube.com/watch?v=...) to inspect directly.",
    ).optional(),
    "country": z.string().regex(new RegExp("^[A-Z]{2}$", "u")).optional()
        .describe(
            'Two-letter ISO country code for YouTube search ranking (default "US").',
        ),
});
