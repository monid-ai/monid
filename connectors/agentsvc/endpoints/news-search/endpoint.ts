import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNewsSearchBody } from "./schema/inputs.ts";

/**
 * POST /api/v1/proxy/news-search (flat $0.005 per successful call).
 *
 * Usage overrides the provider's placeholder PER_CALL with this service's
 * published price (https://agentsvc.io/api/v1/services/news-search, `price_usdc`).
 * Estimate and evidence are compiler-synthesized (flat model).
 */
export default defineEndpoint({
    meta: {
        displayName: "agentsvc News Search",
        summary: "Search recent English-language news by keyword.",
        description:
            "Search news articles and headlines by keyword. The index holds about " +
            "100,000 English-language web articles a day, built from the GDELT " +
            "Project, covers the last 14 days and updates every 15 minutes; Hacker " +
            "News items are included. Each article has title, url, source and " +
            "published_at. Up to 100 articles per call. To monitor a topic, pass " +
            'since (the time of your last call) with sort: "date" to get only new ' +
            "articles. Filter by category, domains, exclude_domains and tone. " +
            "Returns headlines and snippets, not full text; pass article URLs to " +
            "agentsvc#web-scrape to read them. For crypto outlets use " +
            "agentsvc#crypto-news.",
        docsUrl: "https://agentsvc.io/services/news-search.md",
        categories: ["news-search"],
        notes: ["$0.005 per call. A failed call is not charged."],
    },
    endpoint: "/news-search",
    request: { method: "POST", path: "/api/v1/proxy/news-search" },
    input: { schema: { body: zNewsSearchBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.005 },
        },
    },
});
