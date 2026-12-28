import { z } from "zod";

/** `GET /v1/facebook/comments` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zFacebookListCommentsQueryParams = z.object({
    feedback_id: z.string().regex(new RegExp("^[A-Za-z0-9+/=_-]{8,400}$"))
        .describe(
            "`feedback_id` of a post, photo, video or reel, as the posts routes return it.",
        ),
    sort: z.enum(["relevant", "newest", "all"]).describe(
        "Most relevant, newest first, or all comments.",
    ).optional(),
    cursor: z.string().describe(
        "`pagination.next_cursor` from the previous page; empty for the first page.",
    ).optional(),
}).strict();
