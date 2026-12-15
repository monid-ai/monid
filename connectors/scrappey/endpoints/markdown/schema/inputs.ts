import { z } from "zod";
import { browser, proxy, target } from "../../../schema/common.ts";

/** `request.get` with `markdown: true` (docs.scrappey.com "request.get" →
 *  "Return the page as Markdown", 2026-12-15). `cmd`, `markdown` and
 *  `filter` are pinned by the endpoint and not mirrored. */
export const zMarkdownBody = z.object({
    ...target,
    requestType: z.enum(["browser", "request"]).describe(
        "'browser' (default): render the page in a real browser, 1 credit. " +
            "'request': convert the raw HTML of a direct HTTP request, no " +
            "JavaScript, 0.1 credit — enough for static pages.",
    ).optional(),
    includeLinks: z.boolean().describe(
        "Keep hyperlinks in the Markdown.",
    ).optional(),
    includeImages: z.boolean().describe(
        "Keep images in the Markdown.",
    ).optional(),
    ...proxy,
    ...browser,
}).strict();
