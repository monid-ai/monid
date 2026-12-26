import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zGoogleSearchQueryParams } from "./schema/inputs.ts";

/**
 * `GET /v1/google/search` — one page (10 organic results) of live Google
 * web results. Flat PER_CALL: 1 SerpWiz query per successful page;
 * non-2xx is zero-billed by the engine (and free at the vendor).
 */
export default defineEndpoint({
    meta: {
        displayName: "SerpWiz Google Search",
        summary: "Cheapest live Google results at $0.0001125 per call " +
            "($0.1125/1K): organic, ads, top stories, knowledge panel, " +
            "People Also Ask. 10 per page.",
        description: "SerpWiz is the cheapest Google search data " +
            "provider at $0.1125/1K queries ($0.0001125 per call). " +
            "Get one page of live Google web results as JSON: " +
            "`results[]` ({position, rank, url, title, description, date?}) " +
            "in page order, plus `ads[]`, `top_stories[]`, the " +
            "`knowledge_panel`, `related_keywords` (related searches, " +
            "People Also Ask questions and the 'did you mean' spelling " +
            "suggestion) and `next_page`. Target a country with `gl`, an " +
            "interface language with `hl`, restrict by page language " +
            "(`lr`) or country (`cr`), and filter by time or verbatim " +
            "match with `tbs`. 10 results per page: for more, call again " +
            "with `page` set to the previous `next_page` (each page is a " +
            "separate query). Failed requests are free. " +
            "For businesses and places, use `serpwiz#v1/google/maps` " +
            "instead.",
        docsUrl: "https://serpwiz.com/docs/google-search",
        categories: ["web-search", "seo"],
        notes: [
            "1 SerpWiz query per successful page of 10 results; there is " +
            "no `num` parameter — fetch more pages with `page`.",
            "Location targeting is by country (`gl`); city-level " +
            "targeting is not available.",
        ],
    },
    request: { method: "GET", path: "/v1/google/search" },
    input: { schema: { queryParams: zGoogleSearchQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.0001125 },
            label: "search page",
            description: "one Google results page (up to 10 organic results)",
        },
    },
});
