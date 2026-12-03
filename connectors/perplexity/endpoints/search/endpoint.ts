import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import {
    zPerplexitySearchBody,
    zPerplexitySearchQuery,
} from "./schema/inputs.ts";

/**
 * POST /search — ranked web results with extracted page text.
 *
 * Price depends on `search_type`: a COMPOSITE of one component per type,
 * counted under the request's price selector (the kling posture). One
 * request is one billing unit, also for a `query` array. A search that
 * found nothing (`results: []`) bills 0 although the vendor bills it, the
 * search1api and keenable posture.
 */
export default defineEndpoint({
    meta: {
        displayName: "Perplexity Search",
        summary: "Search the web and get ranked results with extracted " +
            "page text.",
        description: "Search the web with the Perplexity Search API. " +
            "Each result contains a title, URL, and text snippet. It can " +
            "also include publication and update dates. Send one query " +
            "or up to 5 in one request. Request up to 20 results. The " +
            "default limit is 10. Cap snippet size with " +
            "`max_tokens_per_page`. Restrict to or exclude domains, filter " +
            "by language, recency, or publication and update dates, bias " +
            "results by country or coordinates (`latitude` and " +
            "`longitude`), or search the web as of a past time " +
            '(`snapshot_as_of`). Set `search_type: "fast"` for ' +
            "lower-latency results in the same format.",
        docsUrl: "https://docs.perplexity.ai/api-reference/search-post",
        categories: ["web-search"],
        notes: [
            '$0.005 per search with `search_type: "web"` (default), ' +
            '$0.001 with "fast".',
            "Monid charges zero for a successful search with no results. " +
            "Perplexity still bills the broker.",
            "A `query` array of up to 5 queries is one search, billed " +
            "once.",
            "Send `latitude` and `longitude` together when biasing " +
            "results by coordinates.",
            "`snapshot_as_of` cannot be combined with " +
            "`search_recency_filter`, the publication date filters, or the " +
            "last-updated filters. It can return fewer results than " +
            "`max_results`, or none.",
            "Do not use `search_recency_filter` with " +
            "`search_after_date_filter` or `search_before_date_filter`.",
        ],
    },
    request: { method: "POST", path: "/search" },
    input: {
        schema: {
            queryParams: zPerplexitySearchQuery,
            body: zPerplexitySearchBody.extend({
                search_type: zPerplexitySearchBody.shape.search_type
                    .unwrap().default("web"),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                web: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "web searches with results",
                    description: "$5.00 per 1K web searches",
                    consumes: { credit: "default", amount: 0.005 },
                },
                fast: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "fast searches with results",
                    description: "$1.00 per 1K fast searches",
                    consumes: { credit: "default", amount: 0.001 },
                },
            },
        },
        /** The hold promises one search of the requested type. */
        estimate: ({ data }) => ({
            counts: { [data.input.body.search_type]: 1 },
        }),
        /** One search of the requested type, 0 for `results: []` or a
         *  body without a results array. */
        evidence: ({ data, utils }) => {
            const results = utils.json.optionalGet(data.output, "$.results");
            const n = Array.isArray(results) && results.length > 0 ? 1 : 0;
            return { counts: { [data.input.body.search_type]: n } };
        },
    },
});
