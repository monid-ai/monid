import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zWebSearchQueryParams } from "./schema/inputs.ts";

/**
 * Desearch `GET /web` — web search results.
 *
 * Rate card (https://api.desearch.ai/pricing.json, "Web Search", read
 * 2026-12-08): $0.10 per 100 searches = $0.001 per search. A search with
 * no results (`data: []`, also a blocked query or a `start` past the end)
 * is not charged, so the call counts only when `data` is non-empty. The
 * body is a JSON object carrying `cost_usd`, which the provider
 * consolidate claims.
 */
export default defineEndpoint({
    meta: {
        displayName: "Desearch Web Search",
        summary: "Search the web and get ranked results (title, link, " +
            "snippet).",
        description: "Search the web and get up to 20 ranked results per " +
            "call under `data`, each with `title`, `link` and `snippet` " +
            "(an empty string when the page has no summary). Page with " +
            "`start`, the number of results to skip. A search with no " +
            "results returns `data: []` and costs nothing. Snippets only: " +
            "pass a result link to `desearch#web/extract` for the page " +
            "text.",
        docsUrl: "https://www.desearch.ai/docs/api-reference/get-web",
        categories: ["web-search"],
        notes: ["$0.001 per search that returns results; empty is free."],
    },
    request: { method: "GET", path: "/web" },
    input: { schema: { queryParams: zWebSearchQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            // $0.10 / 100 searches (pricing.json "Web Search")
            consumes: { credit: "default", amount: 0.001 },
            unit: Unit.RESULT,
            label: "searches with results",
            description: "one /web call that returned at least one result",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const results = utils.json.optionalGet(data.output, "$.data");
            return {
                counts: {
                    RESULT: Array.isArray(results) && results.length > 0
                        ? 1
                        : 0,
                },
            };
        },
    },
});
