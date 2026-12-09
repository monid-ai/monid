import { z } from "zod";

/** `GET /google/news` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zGoogleNewsQueryParams = z.object({
    q: z.string().min(1).max(500).describe(
        "Search query for news articles (optional if using tokens)",
    ).optional(),
    gl: z.string().min(2).max(2).describe(
        "Country code for geographic location (2 characters, e.g., us, uk, de)",
    ).optional(),
    hl: z.string().min(2).max(2).describe(
        "Language code for the search interface (2 characters, e.g., en, de, fr). Default: en",
    ).optional(),
    topic_token: z.string().min(1).max(200).describe(
        "Token for specific news topic browsing (cannot use with q parameter)",
    ).optional(),
    kgmid: z.string().max(100).regex(new RegExp("^\\/[mg]\\/")).describe(
        "Knowledge Graph entity ID (format: /m/... or /g/..., use alone; cannot use with q parameter)",
    ).optional(),
    publication_token: z.string().min(1).max(200).describe(
        "Token for specific publication browsing (cannot use with q parameter)",
    ).optional(),
    section_token: z.string().min(1).max(200).describe(
        "Token for specific news section (cannot use with q parameter)",
    ).optional(),
    story_token: z.string().min(1).max(2000).describe(
        "Token for specific story cluster (cannot use with q parameter)",
    ).optional(),
    so: z.enum(["0", "1"]).describe("Sort order (0 = relevance, 1 = date)")
        .optional(),
    start: z.number().int().min(0).describe(
        "Starting offset for pagination (0-based). Cannot be used with page parameter.",
    ).optional(),
    page: z.number().int().min(1).describe(
        "Page number for pagination (1-based). Default: 1",
    ).optional(),
}).strict();
