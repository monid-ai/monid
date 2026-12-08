import { defineEndpoint } from "@shared/core";
import { zValyuSearchBody } from "./schema/inputs.ts";

/** POST /v1/search — Valyu Search */
export default defineEndpoint({
    meta: {
        displayName: "Valyu Search",
        summary: "Search web, news, academic, and proprietary sources.",
        description:
            "Search with a natural-language query and receive ranked " +
            "results with source URLs, extracted content, relevance scores, " +
            "and source metadata. Filter by datasets, collections, or " +
            "domains, enforce strict dataset scope via scope_policy, bound " +
            "publication dates and country, use fast_mode for low-latency " +
            "web and financial retrieval, or enable historical_cache for " +
            "point-in-time searches.",
        docsUrl: "https://docs.valyu.ai/api-reference/endpoint/search",
        categories: ["web-search", "news-search"],
        notes: [
            "Source-dependent per-result pricing (e.g. $0.000625/web result, " +
            "$0.0003125/arXiv or PubMed result): the pre-run estimate is " +
            "empty (no price quote or hold), NOT a free search. Actual USD " +
            "cost comes from total_deduction_dollars or per-result prices.",
            "max_price caps worst-case request cost in Valyu's pricing " +
            "units (not plain US dollars). Most proprietary sources require " +
            "a subscription. The standard result cap is 20.",
            "Sub-day ISO timestamps require historical_cache: true. " +
            "scope_policy: strict requires 1-128 dataset IDs and rejects " +
            "presets, domains, URLs, 'web', and search_type: web. Valyu " +
            "validates cross-field combinations (fast_mode cannot be used " +
            "with proprietary; url_only requires web or news).",
        ],
    },
    request: { method: "POST", path: "/v1/search" },
    input: {
        schema: {
            body: zValyuSearchBody.extend({
                query: zValyuSearchBody.shape.query.min(1),
            }),
        },
    },
    usage: {
        // Source-dependent per-result retrieval has no fixed input-derived
        // dollar quote without knowing which datasets will return results.
        estimate: () => ({ counts: {} }),
    },
});
