import { z } from "zod";

/** `GET /facebook/page` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zFacebookPageQueryParams = z.object({
    handle: z.string().min(2).max(100).regex(new RegExp("^[A-Za-z0-9.\\-]+$"))
        .describe(
            "Facebook page handle, without the @ or the facebook.com prefix",
        ),
}).strict();
