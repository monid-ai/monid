import { z } from "zod";

/** `GET /v1/facebook/pages/{profile_id}/posts` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2027-01-02). Documented no-op params are not mirrored. */
export const zFacebookListPagePostsPathParams = z.object({
    profile_id: z.string().min(1).max(2000).describe(
        "The page or profile's URL, or its `profile_id`, such as `100044561550831`.",
    ),
}).strict();

export const zFacebookListPagePostsQueryParams = z.object({
    cursor: z.string().describe(
        "`pagination.next_cursor` from the previous page; empty for the first page.",
    ).optional(),
}).strict();
