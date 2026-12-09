import { z } from "zod";

/** `GET /x-twitter/profile` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zXTwitterProfileQueryParams = z.object({
    handle: z.string().regex(new RegExp("^[A-Za-z0-9_]{1,15}$")).describe(
        "One of handle or rest_id is required.",
    ).optional(),
    rest_id: z.string().regex(new RegExp("^\\d{5,25}$")).describe(
        "One of handle or rest_id is required.",
    ).optional(),
    tweet_id: z.string().regex(new RegExp("^\\d{5,25}$")).optional(),
}).strict();
