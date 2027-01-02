import { z } from "zod";

/** `GET /v1/facebook/posts/{story_id}` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2027-01-02). Documented no-op params are not mirrored. */
export const zFacebookGetPostPathParams = z.object({
    story_id: z.string().min(1).max(2000).describe(
        "URL of a post, photo, video or reel, or the post's `story_id` from a posts list. Share links work too.",
    ),
}).strict();
