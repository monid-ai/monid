import { z } from "zod";

/** `GET /tiktok/challenges/posts` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zTiktokChallengePostsQueryParams = z.object({
    challenge_id: z.string().min(1).max(100).describe(
        "One of challenge_id or challenge_name is required. TikTok challenge identifier.",
    ).optional(),
    challenge_name: z.string().min(1).max(255).describe(
        "One of challenge_id or challenge_name is required. Challenge slug or name.",
    ).optional(),
    region: z.string().max(10).describe("Optional region code.").optional(),
    count: z.number().int().min(1).max(50).describe(
        "Number of posts to return (1-50).",
    ).optional(),
    /** TikTok returns `cursor` as an integer but reads it as a query
     *  string, so the integer is the same wire value and passes back
     *  unchanged. */
    cursor: z.union([z.string().max(100), z.number().int().min(0)]).describe(
        "Pagination cursor from a previous response. Omit for the first page.",
    ).optional(),
}).strict();
