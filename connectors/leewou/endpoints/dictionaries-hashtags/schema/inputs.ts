import { z } from "zod";

/** Leewou `GET /v1/dictionaries/hashtags` query (operation
 *  `listHashtags`,
 *  https://api.leewou.com/v1/openapi.json, 2026-12-09). */
export const zHashtagsQueryParams = z.strictObject({
    platform: z.enum(["instagram", "tiktok"]).describe("instagram or tiktok."),
    query: z.string().min(1).max(80).describe("A word, with or without #."),
    limit: z.number().int().min(1).max(50).describe(
        "Results to return, 1–50. Default: 15.",
    ).optional(),
});
