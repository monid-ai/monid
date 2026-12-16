import { z } from "zod";

/** `GET /x-twitter/user/tweets` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zXTwitterUserTweetsQueryParams = z.object({
    handle: z.string().regex(new RegExp("^[A-Za-z0-9_]{1,15}$")),
    count: z.number().int().min(1).max(100).optional(),
    cursor: z.string().max(200).optional(),
    with_replies: z.boolean().optional(),
    groupthreads: z.boolean().optional(),
    since: z.string().max(40).optional(),
}).strict();
