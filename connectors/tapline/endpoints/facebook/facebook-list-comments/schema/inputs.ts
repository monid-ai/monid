import { z } from "zod";

/** `GET /v1/facebook/comments` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2027-01-02). Documented no-op params are not mirrored. */
export const zFacebookListCommentsQueryParams = z.object({
    feedback_id: z.string().min(1).max(2000).describe(
        "URL of a post, photo, video or reel, or its `feedback_id` as the posts endpoints return it. For the next pages, send the `feedback_id` of the first answer: it is faster than the URL.",
    ),
    sort: z.enum(["relevant", "newest", "all"]).describe(
        "Most relevant, newest first, or all comments.",
    ).optional(),
    cursor: z.string().describe(
        "`pagination.next_cursor` from the previous page; empty for the first page.",
    ).optional(),
}).strict();
