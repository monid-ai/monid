import { z } from "zod";

/** `GET /v1/instagram/user/reels` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zInstagramGetUserReelsQueryParams = z.object({
    max_id: z.string().max(512).regex(
        new RegExp("^[A-Za-z0-9+/=_\\-:.]{1,512}$"),
    ).describe(
        "The `pagination.next_cursor` from the previous page. Omit it for the first page. It is base64, so percent-encode `+` and `/` in a hand-built URL.",
    ).optional(),
    user_id: z.string().regex(new RegExp("^[0-9]{1,20}$")).describe(
        "Numeric Instagram user id; wins over `handle`. One of `handle` or `user_id` is required.",
    ).optional(),
    handle: z.string().regex(new RegExp("^@?[A-Za-z0-9._]{1,30}$")).describe(
        "Instagram handle, with or without a leading @. One of `handle` or `user_id` is required.",
    ).optional(),
}).strict();
