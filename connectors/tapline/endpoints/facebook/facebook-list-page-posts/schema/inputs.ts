import { z } from "zod";

/** `GET /v1/facebook/pages/{profile_id}/posts` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zFacebookListPagePostsPathParams = z.object({
    profile_id: z.string().regex(new RegExp("^\\d{1,20}$")).describe(
        "The page or profile's `profile_id`, such as `100044561550831`, from `/resolve` on its URL or `page.profile_id` in any answer.",
    ),
}).strict();

export const zFacebookListPagePostsQueryParams = z.object({
    cursor: z.string().describe(
        "`pagination.next_cursor` from the previous page; empty for the first page.",
    ).optional(),
}).strict();
