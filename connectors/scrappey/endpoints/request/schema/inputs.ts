import { z } from "zod";
import {
    browser,
    extraction,
    outputs,
    proxy,
    target,
} from "../../../schema/common.ts";

/** `POST /api/v1` request commands (docs.scrappey.com "request.get",
 *  "request.post", "Other request commands", 2026-12-15). The session
 *  commands and `session` itself are left out on purpose (provider.ts). */
export const zRequestBody = z.object({
    cmd: z.enum([
        "request.get",
        "request.post",
        "request.put",
        "request.patch",
        "request.delete",
    ]).describe("The HTTP method to send, as a Scrappey command."),
    ...target,
    postData: z.union([z.string(), z.record(z.string(), z.unknown())])
        .describe(
            "Request body for post, put and patch. A form string " +
                "('a=1&b=2') by default; for JSON pass an object and set " +
                'customHeaders {"content-type": "application/json"}.',
        ).optional(),
    requestType: z.enum(["browser", "request"]).describe(
        "'browser' (default): a real browser renders the page, 1 credit. " +
            "'request': a direct HTTP request with a browser fingerprint, " +
            "no JavaScript, about 5 s, 0.1 credit.",
    ).optional(),
    ...proxy,
    ...browser,
    ...outputs,
    ...extraction,
}).strict();
