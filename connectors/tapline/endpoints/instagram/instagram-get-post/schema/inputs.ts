import { z } from "zod";

/** `GET /v1/instagram/post` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zInstagramGetPostQueryParams = z.object({
    region: z.string().regex(new RegExp("^[A-Za-z]{2}$")).describe(
        "Two-letter country code for the exit the request leaves from. Defaults to US, where Instagram shows licensed music.",
    ).optional(),
    include_play_count: z.boolean().describe(
        "Set to false to return the `metrics` play and view counts as null and skip the extra lookup they need. Defaults to true. Only reels carry a play count.",
    ).optional(),
    include_older_play_count: z.boolean().describe(
        "Set to true to find the play count of an older reel: the lookup reads up to 20 pages (240 reels) of the owner's reels tab instead of 3. Each extra page is one more upstream request, about 1 second. Defaults to false.",
    ).optional(),
    url: z.string().describe(
        "Instagram post or reel URL: https://www.instagram.com/p/<shortcode>/, /reel/<shortcode>/, /reels/<shortcode>/, /tv/<shortcode>/ or a /share/<code> link, on instagram.com or instagr.am. Query strings are allowed.",
    ),
}).strict();
