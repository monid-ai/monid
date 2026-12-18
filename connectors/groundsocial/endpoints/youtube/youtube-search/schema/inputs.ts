import { z } from "zod";

/** Mirrors `GET /v1/youtube/search` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsYoutubeYoutubeSearchQueryParams = z.object({
    q: z.string().min(1).max(300).describe("What to search for."),
    type: z.enum(["all", "video", "short", "channel", "playlist", "movie"])
        .optional(),
    sort: z.enum(["relevance", "popular", "date", "rating"]).optional(),
    upload_date: z.enum(["hour", "today", "week", "month", "year"]).optional(),
    duration: z.enum(["short", "medium", "long"]).optional(),
    features: z.string().max(200).describe(
        "Comma list of: live, 4k, hd, subtitles, creative_commons, 360, vr180, 3d, hdr, location, purchased.",
    ).optional(),
    region: z.string().regex(/^[A-Za-z]{2}$/).describe(
        "ISO 3166-1 alpha-2 country: the results a visitor there sees.",
    ).optional(),
    language: z.string().regex(/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/).describe(
        "ISO 639-1 language code (en, es, pt-BR).",
    ).optional(),
    details: z.enum(["0", "1", "true", "false"]).optional(),
    after: z.string().min(8).max(64).regex(/^[A-Za-z0-9_-]+$/).describe(
        "The previous page\u2019s `nextPageToken`. Tokens last 6 hours.",
    ).optional(),
}).strict();
