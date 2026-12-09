import { z } from "zod";

/** `GET /facebook/profile/feed` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zFacebookProfileFeedQueryParams = z.object({
    handle: z.string().min(2).max(100).regex(new RegExp("^[A-Za-z0-9.\\-]+$"))
        .describe(
            "Facebook profile handle, without the @ or the facebook.com prefix",
        ),
}).strict();
