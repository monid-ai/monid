import { z } from "zod";

/** `GET /v1/tiktok/profile` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zTiktokGetProfileQueryParams = z.object({
    handle: z.string().regex(new RegExp("^@?[A-Za-z0-9_.]{1,30}$")).describe(
        "TikTok handle, with or without a leading @. One of `handle` or `user_id` is required.",
    ).optional(),
    user_id: z.string().regex(new RegExp("^[0-9]{1,20}$")).describe(
        "Numeric TikTok user id (`user.id`), such as `6659752019493208069`. One of `handle` or `user_id` is required.",
    ).optional(),
}).strict();
