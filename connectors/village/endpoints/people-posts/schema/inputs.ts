import { z } from "zod";
import { zPersonLinkedinUrl } from "../../../schema/common.ts";

/**
 * POST /v2/people/posts body — the vendor mirror (openapi.json
 * `get_person_posts`, 2026-12-15). The binding omits `limit` and
 * `toRequest` pins it to 50.
 */
export const zPostsBody = z.object({
    linkedin_url: zPersonLinkedinUrl,
    cursor: z.string().min(1).describe(
        "pagination.cursor from the previous call, for older posts.",
    ).optional(),
    limit: z.number().int().min(1).max(50).describe(
        "Posts per call, 1-50 (Village's default 20).",
    ).optional(),
}).strict();
