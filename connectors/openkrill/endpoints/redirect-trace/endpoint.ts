import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Redirect Trace",
        summary: "Show the redirect chain and main headers of a web address.",
        description:
            "Returns each hop with its status code and target, the final " +
            "address and status, whether http is upgraded to https, and " +
            "the main response headers. At most 6 redirects are followed. " +
            "Not for private addresses or for reading page content.",
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: ["seo"],
    },
    endpoint: "/site/trace-redirects",
    request: { method: "POST", path: "/site-check/tools/trace_redirects" },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.002 },
        },
    },
});
