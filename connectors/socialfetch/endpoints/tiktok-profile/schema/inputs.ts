import { z } from "zod";

/** `GET /v1/tiktok/profiles/{handle}` path parameters. */
export const zTiktokProfilePathParams = z.object({
    handle: z.string().min(1).max(128).describe(
        "TikTok handle to look up, with or without a leading @.",
    ),
}).strict();

/** The route takes no query parameters. */
export const zTiktokProfileQueryParams = z.object({}).strict();
