import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zWebSearchBody } from "./schema/inputs.ts";

/**
 * POST /api/v1/proxy/web-search (flat $0.0055 per successful call).
 *
 * Usage overrides the provider's placeholder PER_CALL with this service's
 * published price (https://agentsvc.io/api/v1/services/web-search, `price_usdc`).
 * Estimate and evidence are compiler-synthesized (flat model).
 */
export default defineEndpoint({
    meta: {
        displayName: "agentsvc Web Search",
        summary: "Search the web and get ranked titles, URLs and snippets.",
        description:
            "Search the live web and get up to 10 ranked results as JSON (title, " +
            "URL, snippet) from an independent web index (Mojeek), any topic, any " +
            "language. Long questions work: when no page matches every word, the " +
            "search runs again with the key terms and relaxed_query says which " +
            "terms were used. Returns links and snippets, not page content; pass " +
            "result URLs to agentsvc#web-scrape to read a page. For recent news " +
            "use agentsvc#news-search. The response carries an attribution field " +
            "with the credit the vendor asks you to show with the results.",
        docsUrl: "https://agentsvc.io/services/web-search.md",
        categories: ["web-search"],
        notes: ["$0.0055 per call. A failed call is not charged."],
    },
    endpoint: "/web-search",
    request: { method: "POST", path: "/api/v1/proxy/web-search" },
    input: { schema: { body: zWebSearchBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.0055 },
        },
    },
});
