import { z } from "zod";

/** `GET /v1/instagram/user/posts` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zInstagramGetUserPostsQueryParams = z.object({
    handle: z.string().regex(new RegExp("^@?[A-Za-z0-9._]{1,30}$")).describe(
        "Instagram handle, with or without a leading @.",
    ),
    next_max_id: z.string().max(512).regex(
        new RegExp("^[A-Za-z0-9+/=_\\-:.]{1,512}$"),
    ).describe(
        "The `pagination.next_cursor` from the previous page, or `recent_posts.pagination.next_cursor` from `/v1/instagram/profile`. Omit it for the first page.",
    ).optional(),
    region: z.string().regex(new RegExp("^[A-Za-z]{2}$")).describe(
        "Two-letter country code for the exit the request leaves from. Defaults to US, where Instagram shows licensed music.",
    ).optional(),
}).strict();
