import { z } from "zod";

/** `GET /v1/instagram/profile` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zInstagramGetProfileQueryParams = z.object({
    handle: z.string().regex(new RegExp("^@?[A-Za-z0-9._]{1,30}$")).describe(
        "Instagram handle, with or without a leading @.",
    ),
    media: z.enum(["full", "compact"]).describe(
        "Defaults to `compact`: the largest image and best video per media item. Set to `full` for every size.",
    ).optional(),
    include_recent_media: z.boolean().describe(
        "Set to false to skip the recent posts and reels for a lighter, faster call: `recent_posts` and `recent_reels` come back null and `recent_posts_status` is `skipped`. Defaults to true.",
    ).optional(),
}).strict();
