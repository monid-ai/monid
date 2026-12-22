import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "R04 GEO & AI Search Visibility",
        summary:
            "Measure Google organic, AI Overview & ChatGPT brand citations + robots.txt audit ($0.25/call).",
        description:
            "Use when measuring brand citations in Google AI Overview and ChatGPT Search vs organic SERP, rival cited domains, and robots.txt AI crawler blocks. Supply brand_domain and 1–3 queries (optional brand_aliases, country, check_site_crawler_access). Separates search hits, mentions and citations across Google and ChatGPT, with a 0–100 GEO score. $0.25/call ($0 on errors). Incomplete required probes return HTTP 503 with no charge.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/geo-ai-search-visibility.json",
        categories: ["geo", "seo"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/geo-ai-search-visibility",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.25 },
        },
    },
});
