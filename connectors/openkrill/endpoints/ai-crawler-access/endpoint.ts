import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "AI Crawler Access",
        summary: "Check which AI crawlers robots.txt allows on a page.",
        description:
            "For 14 AI crawlers, says whether robots.txt allows the page " +
            "and which rule decided it, with the sitemaps, the redirect " +
            "chain, the robots header and meta tag, and one verdict on " +
            "whether ChatGPT can read the page. The test is by user agent " +
            "from OpenKrill's servers, not from the vendors' addresses.",
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: ["geo", "seo"],
    },
    endpoint: "/site/ai-crawler-access",
    request: {
        method: "POST",
        path: "/site-check/tools/check_ai_crawler_access",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.002 },
        },
    },
});
