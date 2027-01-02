import { z } from "zod";

/** `GET /google-trends/interest` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zGoogleTrendsInterestQueryParams = z.object({
    q: z.string().min(1).max(550).regex(
        new RegExp(
            "^\\s*[^,\\s](?:[^,]{0,98}[^,\\s])?\\s*(?:,\\s*[^,\\s](?:[^,]{0,98}[^,\\s])?\\s*){0,4}$",
        ),
    ).describe(
        'The search keyword to analyze (e.g., "tesla"). To compare keywords, pass up to 5 terms separated by commas (e.g., "tesla,bitcoin"). Each term can be up to 100 characters.',
    ),
    geo: z.string().min(1).max(10).describe(
        'Geographic location code (e.g., "US", "DE", "GB", "Worldwide")',
    ).optional(),
    time_range: z.enum([
        "1h",
        "4h",
        "1d",
        "7d",
        "30d",
        "90d",
        "1y",
        "5y",
        "all",
    ]).describe("Time period for data: 1h, 4h, 1d, 7d, 30d, 90d, 1y, 5y, all")
        .optional(),
    hl: z.string().min(2).max(2).describe(
        "2-letter language code for results (e.g., en, es, fr, de)",
    ).optional(),
    search_type: z.enum(["web", "images", "news", "youtube", "shopping"])
        .describe("Type of search: web, images, news, youtube, shopping")
        .optional(),
}).strict();
