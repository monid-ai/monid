import { z } from "zod";

/** `GET /v1/twitter/tweet` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zTwitterGetTweetQueryParams = z.object({
    url: z.string().describe(
        "Post URL on x.com, twitter.com, mobile.twitter.com or a www. host: /<handle>/status/<id>, /i/status/<id> or /i/web/status/<id>. Trailing segments such as /photo/1 and query strings such as ?s=20 are allowed.",
    ),
}).strict();
