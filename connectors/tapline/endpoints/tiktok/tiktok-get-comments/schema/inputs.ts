import { z } from "zod";

/** `GET /v1/tiktok/video/comments` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zTiktokGetCommentsQueryParams = z.object({
    cursor: z.number().int().min(0).describe(
        "The `cursor` from the previous page. Omit it for the first page.",
    ).optional(),
    url: z.string().describe(
        "A TikTok video or photo post URL: `https://www.tiktok.com/@<handle>/video/<id>`, `/photo/<id>`, or a `https://vm.tiktok.com/<code>/` share link.",
    ),
    include_author_region: z.boolean().describe(
        "Set to `true` to add each commenter's country as `user.region`, when the commenter has a public video. About one more upstream read per commenter.",
    ).optional(),
}).strict();
