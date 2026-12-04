import { z } from "zod";

/** Mirrors `GET /v1/tiktok/search/videos` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsTiktokTiktokSearchVideosQueryParams = z.object({
    q: z.string().min(1).max(200).describe("Keyword or phrase."),
    cursor: z.string().min(1).max(20).describe(
        "The previous page\u2019s `cursor`, for the next page. Omit for the first.",
    ).optional(),
}).strict();
