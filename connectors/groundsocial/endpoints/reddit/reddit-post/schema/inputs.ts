import { z } from "zod";

/** Mirrors `GET /v1/reddit/posts/{id}` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsRedditRedditPostPathParams = z.object({
    id: z.string().min(1).max(300).describe(
        "A post id (1y1u285), fullname (t3_1y1u285) or post URL.",
    ),
}).strict();

export const zGsRedditRedditPostQueryParams = z.object({
    sort: z.enum(["confidence", "top", "new", "controversial", "old", "qa"])
        .describe('Comment order. Default confidence ("best").').optional(),
    limit: z.number().int().min(1).max(500).describe(
        "Top-level comments, 1 to 500.",
    ).optional(),
}).strict();
