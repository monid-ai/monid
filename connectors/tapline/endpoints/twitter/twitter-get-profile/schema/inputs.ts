import { z } from "zod";

/** `GET /v1/twitter/profile` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zTwitterGetProfileQueryParams = z.object({
    handle: z.string().regex(new RegExp("^@?[A-Za-z0-9_]{1,15}$")).describe(
        "X handle, with or without a leading @. One of `handle` or `user_id` is required.",
    ).optional(),
    user_id: z.string().regex(new RegExp("^[0-9]{1,19}$")).describe(
        "Numeric X user id, such as `1952858158382428160`; it survives handle changes. One of `handle` or `user_id` is required.",
    ).optional(),
}).strict();
