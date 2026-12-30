import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zNewsBody } from "./schema/inputs.ts";

/**
 * `POST /news`: recent articles, newest first. 1 credit per news search
 * that returns at least one article; none costs 0. No meter in the
 * response, so the evidence is the 0|1 "answered" count.
 */
export default defineEndpoint({
    meta: {
        displayName: "News Search",
        summary: "Find recent news articles on a topic, newest first.",
        description: "Search recent news and get up to 50 articles, newest " +
            "first, each with title, URL, source, publication date and " +
            "snippet. Window from the last hour to the last month, lean " +
            "toward a country's edition, and allow or block up to 15 sites. " +
            "1 credit per search; a search with no articles costs 0.",
        docsUrl: "https://hydrafetch.com/docs/endpoints/news",
        categories: ["news-search"],
    },
    request: { method: "POST", path: "/news" },
    input: { schema: { body: zNewsBody } },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "searches",
            description: "news searches that returned at least one article",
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
