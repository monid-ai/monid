import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSearchQueryParams } from "./schema/inputs.ts";

/**
 * GET /news-api/search — ranked news search, grouped into stories.
 *
 * Priced by `effort` (1 / 5 / 10 credits for low / medium / high), so the
 * model is a leaf `PER_UNIT` in `CREDIT` units (the orbit form): the count
 * IS the draw. The estimate reads the requested effort, defaulted at the
 * binding to the vendor's documented `medium`; the evidence reads the
 * same requested effort, because the vendor charges the effort asked for
 * (not the `effort` the response reports). An empty
 * success is still charged by the vendor, so it counts the same.
 */
export default defineEndpoint({
    meta: {
        displayName: "NewsCatcher News Search",
        summary: "Search the last 30 days of news in every language, " +
            "ranked and grouped into stories.",
        description: "Find the best news articles for a request in plain " +
            "words or keywords, in any language, over the last 30 days. " +
            "Each article is scored on relevance, publisher authority, how " +
            "many newsrooms cover its story and freshness; `effort` adds a " +
            "rerank (medium) or an LLM judgement that also merges stories " +
            "about the same event (high). Returns headline, English " +
            "headline, URL, publisher, publication time, language, " +
            "country, snippet and summary per article, each with its story " +
            "id and newsroom count. Filter by publisher, language, " +
            "country, minimum newsrooms and content type. Pass a result's " +
            "`story.id` to newscatcher#news-api/stories/{story_id} for the " +
            "whole story; use newscatcher#news-api/articles for every " +
            "article that matches a boolean query, with an exact total.",
        docsUrl:
            "https://www.newscatcherapi.com/docs/api-reference/search/search-news",
        categories: ["news-search"],
        notes: [
            "Costs 1, 5 or 10 credits by `effort` (low, medium, high; " +
            "medium when unset). A search with no results is still " +
            "charged.",
            "List filters are arrays, e.g. " +
            '{"q": "Nvidia earnings", "languages": ["en", "de"], ' +
            '"search_window": "2d", "effort": "low"}.',
        ],
    },
    request: { method: "GET", path: "/news-api/search" },
    input: {
        schema: {
            // `effort` selects the price: the vendor's documented default
            // is applied at the binding (D25) so the estimate can read it.
            queryParams: zSearchQueryParams.extend({
                effort: zSearchQueryParams.shape.effort.unwrap()
                    .default("medium"),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "news search",
            description:
                "1 credit at effort low, 5 at medium, 10 at high, per " +
                "successful search",
        },
        estimate: ({ data }) => {
            const effort = data.input.queryParams.effort;
            const draw = effort === "high" ? 10 : effort === "low" ? 1 : 5;
            return { counts: { CREDIT: draw } };
        },
        // The vendor charges the effort the caller ASKS for (credits and
        // pricing page: "A search is charged by the effort you ask for"),
        // not the `effort` the response reports, so evidence settles the
        // requested effort, the same as the estimate.
        evidence: ({ data }) => {
            const effort = data.input.queryParams.effort;
            const draw = effort === "high" ? 10 : effort === "low" ? 1 : 5;
            return { counts: { CREDIT: draw } };
        },
    },
});
