import { z } from "zod";
import { proxy, target } from "../../../schema/common.ts";

const { pageUrl: _browserOnly, ...httpTarget } = target;

/** Request commands with `requestType: "request"` (docs.scrappey.com
 *  "Direct HTTP request", 2026-12-15): no browser, so no pageUrl, browser
 *  actions, screenshots or captcha solving. `requestType` is pinned by the
 *  endpoint and not mirrored. */
export const zHttpBody = z.object({
    cmd: z.enum([
        "request.get",
        "request.post",
        "request.put",
        "request.patch",
        "request.delete",
    ]).describe("The HTTP method to send, as a Scrappey command."),
    ...httpTarget,
    postData: z.union([z.string(), z.record(z.string(), z.unknown())])
        .describe(
            "Request body for post, put and patch. A form string " +
                "('a=1&b=2') by default; for JSON pass an object and set " +
                'customHeaders {"content-type": "application/json"}.',
        ).optional(),
    ...proxy,
    markdown: z.boolean().describe(
        "Also return the HTML converted to Markdown in solution.markdown.",
    ).optional(),
    regex: z.union([z.string(), z.array(z.string())]).describe(
        "Regular expression (or expressions) to run over the response; " +
            "matches are returned.",
    ).optional(),
    filter: z.array(z.string()).describe(
        'Keep only these keys of solution, e.g. ["response", ' +
            '"statusCode"], to shrink the response.',
    ).optional(),
}).strict();
