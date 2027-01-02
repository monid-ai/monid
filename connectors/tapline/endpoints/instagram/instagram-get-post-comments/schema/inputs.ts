import { z } from "zod";

/** `GET /v1/instagram/post/comments` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zInstagramGetPostCommentsQueryParams = z.object({
    cursor: z.string().max(512).regex(
        new RegExp("^[A-Za-z0-9+/=_\\-:.]{1,512}$"),
    ).describe(
        "The `cursor` from the previous page. Omit it for the first page.",
    ).optional(),
    url: z.string().describe(
        "Instagram post or reel URL: https://www.instagram.com/p/<shortcode>/, /reel/<shortcode>/, /reels/<shortcode>/, /tv/<shortcode>/ or a /share/<code> link, on instagram.com or instagr.am. Query strings are allowed.",
    ),
}).strict();
