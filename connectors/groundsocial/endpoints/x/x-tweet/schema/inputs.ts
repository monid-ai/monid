import { z } from "zod";

/** Mirrors `GET /v1/x/tweets/{id}` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsXXTweetPathParams = z.object({
    id: z.string().min(1).max(300).describe(
        "A post id or a post URL (x.com or twitter.com).",
    ),
}).strict();

export const zGsXXTweetQueryParams = z.object({}).strict();
