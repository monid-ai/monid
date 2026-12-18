import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTelnyxWebSearchBody } from "./schema/inputs.ts";

/**
 * Telnyx /web_search: ranked live-web results, one flat price per search
 * whatever `count` asks for (the published card is per call, not per
 * result), so a leaf PER_CALL with no quantities fns of its own.
 */
export default defineEndpoint({
    meta: {
        displayName: "Telnyx Web Search",
        summary: "Search the live web; ranked results with several " +
            "snippets each, flat price per search.",
        description: "Real-time web search that returns structured, " +
            "LLM-ready results: each has a title, URL, short description, " +
            "and a list of relevant page snippets (often three to five " +
            "passages), plus thumbnail and favicon URLs when available. " +
            "Results arrive under `results.web`; `results.news` is added " +
            "only when the query surfaces news. Up to 100 results per " +
            "call at one flat price, so asking for more results costs " +
            "nothing extra. Narrow with `include_domains` or " +
            "`exclude_domains` (bare hostnames), a two-letter `country`, " +
            "`safesearch`, and a `freshness` window (`day`, `week`, " +
            "`month`, `year`). Set `livecrawl` to fetch pages at query " +
            "time instead of from the index. Returns snippets, not full " +
            "pages: fetch a result URL with a content-extraction " +
            "endpoint when you need the whole text.",
        docsUrl: "https://developers.telnyx.com/docs/web-search/web-search",
        categories: ["web-search", "news-search"],
        notes: [
            "`include_domains` and `exclude_domains` are mutually " +
            "exclusive: sending both is rejected with a 400 and bills " +
            "nothing.",
            "`results.news` is ABSENT, not an empty array, for most " +
            "queries.",
            "If a `livecrawl: true` search times out (504), retry with " +
            "`livecrawl: false`.",
        ],
    },
    request: { method: "POST", path: "/web_search" },
    input: { schema: { body: zTelnyxWebSearchBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            // $0.005 per search: $5 per 1,000 calls, the published price
            // on https://telnyx.com/products/web-search-api (2026-12-08)
            consumes: { credit: "default", amount: 0.005 },
            label: "search",
        },
    },
});
