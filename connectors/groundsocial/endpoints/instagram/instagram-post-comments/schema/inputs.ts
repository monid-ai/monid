import { z } from "zod";

/** Mirrors `GET /v1/instagram/posts/{shortcode}/comments` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsInstagramInstagramPostCommentsPathParams = z.object({
    shortcode: z.string().min(1).max(300).describe(
        "A post or reel shortcode, or its URL (instagram.com/p/<code>/ or /reel/<code>/).",
    ),
}).strict();

export const zGsInstagramInstagramPostCommentsQueryParams = z.object({
    cursor: z.string().min(1).max(4000).regex(/^[A-Za-z0-9_-]+$/).describe(
        "The previous page\u2019s `next_cursor`. Omit for the first page.",
    ).optional(),
}).strict();
