import { z } from "zod";

/** `GET /google-trends/trending-now` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zGoogleTrendsTrendingNowQueryParams = z.object({
    geo: z.string().max(10).regex(new RegExp("^[A-Z]{2}(-[A-Z0-9]{1,3})?$"))
        .describe(
            'Country or sub-region code (e.g., "US", "US-NY", "DE"). Required: Trending Now has no Worldwide option.',
        ),
    hl: z.string().min(2).max(2).describe(
        "2-letter language code for results (e.g., en, de, fr)",
    ).optional(),
    hours: z.enum(["4", "24", "48", "168"]).describe(
        "Trending window in hours: 4, 24, 48 or 168 (7 days)",
    ).optional(),
    num_news: z.number().int().min(0).max(5).describe(
        "Accepted for compatibility (0 to 5). Google Trends currently embeds no news, so news_articles stays empty whatever the value. A value above 0 only adds a notice field to the output when no trend has a news_id.",
    ).optional(),
    only_active: z.boolean().describe("Keep only trends that are still active")
        .optional(),
    sort: z.enum(["relevance", "title", "search_volume", "recency"]).describe(
        "Result ordering: relevance (upstream order), title, search_volume or recency",
    ).optional(),
    category_id: z.number().int().min(0).describe(
        "Keep only trends whose categories contain this category id (e.g., 17 for Sports)",
    ).optional(),
}).strict();
