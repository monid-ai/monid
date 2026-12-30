import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSearchBody } from "./schema/inputs.ts";

/**
 * `POST /search`: ranked web results. 1 credit per search that returns at
 * least one result; a search with no results costs 0. The response has no
 * meter, so the evidence is the 0|1 "answered" count.
 */
export default defineEndpoint({
    meta: {
        displayName: "Web Search",
        summary: "Search the web and get ranked results with title, URL and " +
            "snippet.",
        description: "Search the live web and get up to 15 ranked results, " +
            "each with title, URL, snippet and rank. Filter by recency " +
            "(day, week, month, year), bias toward a country, and allow or " +
            "block up to 15 domains. Read any result in full with Scrape " +
            "Markdown. 1 credit per search; a search with no results costs " +
            "0.",
        docsUrl: "https://hydrafetch.com/docs/endpoints/search",
        categories: ["web-search"],
    },
    request: { method: "POST", path: "/search" },
    input: { schema: { body: zSearchBody } },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "searches",
            description: "searches that returned at least one result",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.len(data.output, "$.data.results") > 0
                    ? 1
                    : 0,
            },
        }),
    },
});
