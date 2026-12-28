import { z } from "zod";

/** `GET /v1/facebook/groups/{group_id}/posts` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zFacebookListGroupPostsPathParams = z.object({
    group_id: z.string().regex(new RegExp("^\\d{1,20}$")).describe(
        "Numeric group id; `/resolve` turns a group URL into one.",
    ),
}).strict();

export const zFacebookListGroupPostsQueryParams = z.object({
    sort: z.enum(["top", "newest", "recent_activity", "newest_listings"])
        .describe(
            "Top posts, newest first, recent activity first, or newest sale listings first.",
        ).optional(),
    cursor: z.string().describe(
        "`pagination.next_cursor` from the previous page; empty for the first page.",
    ).optional(),
}).strict();
