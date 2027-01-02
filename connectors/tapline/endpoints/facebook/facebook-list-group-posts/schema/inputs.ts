import { z } from "zod";

/** `GET /v1/facebook/groups/{group_id}/posts` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2027-01-02). Documented no-op params are not mirrored. */
export const zFacebookListGroupPostsPathParams = z.object({
    group_id: z.string().min(1).max(2000).describe(
        "The group's URL, or its numeric id.",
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
