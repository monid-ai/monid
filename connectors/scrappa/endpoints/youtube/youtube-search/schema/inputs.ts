import { z } from "zod";

/** `GET /youtube/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zYoutubeSearchQueryParams = z.object({
    query: z.string().min(1).describe(
        "One of query or continuation is required. Search query",
    ).optional(),
    limit: z.number().int().min(1).max(20).describe(
        "Number of results (default: 10, max: 20)",
    ).optional(),
    page: z.number().int().min(1).max(10).describe(
        "Page number (default: 1, max: 10)",
    ).optional(),
    continuation: z.string().min(1).describe(
        "One of query or continuation is required. Token for pagination from previous response",
    ).optional(),
    hl: z.string().min(2).max(2).regex(new RegExp("^[A-Za-z]{2}$"))
        .describe("Language code (e.g., en).").optional(),
    gl: z.string().min(2).max(2).describe("Country code (e.g., US).")
        .optional(),
    type: z.enum(["video", "channel", "playlist", "movie", "all"]).describe(
        "Filter by content type: video, channel, playlist, movie, all (default: all).",
    ).optional(),
    order: z.enum(["date", "rating", "relevance", "viewCount"]).describe(
        "Sort order: date, rating, relevance, viewCount.",
    ).optional(),
    videoDuration: z.enum(["short", "medium", "long"]).describe(
        "Filter by duration: short, medium, long.",
    ).optional(),
    publishedAfter: z.string().describe(
        "Return videos published after a date/time (best-effort; any valid date string, RFC3339 recommended).",
    ).optional(),
    publishedBefore: z.string().describe(
        "Return videos published before a date/time (best-effort; any valid date string, RFC3339 recommended).",
    ).optional(),
    safeSearch: z.enum(["moderate", "none", "strict"]).describe(
        "Content filtering: moderate, none, strict.",
    ).optional(),
}).strict();
