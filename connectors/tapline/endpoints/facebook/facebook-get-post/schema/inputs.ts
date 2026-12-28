import { z } from "zod";

/** `GET /v1/facebook/posts/{story_id}` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zFacebookGetPostPathParams = z.object({
    story_id: z.string().regex(new RegExp("^[A-Za-z0-9+/=_-]{8,400}$"))
        .describe(
            "A post's `story_id`, from a posts list or `/resolve` on the post URL.",
        ),
}).strict();
