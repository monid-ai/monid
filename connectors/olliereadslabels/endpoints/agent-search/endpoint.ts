import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zOllieAgentSearchQueryParams } from "./schema/inputs.ts";

/**
 * GET /api/agent-search — free discovery across Ollie Reads Labels calculators,
 * allergen statistics, and pet emergency references.
 */
export default defineEndpoint({
    meta: {
        displayName: "Ollie Agent Search",
        summary:
            "Search Ollie Reads Labels calculators, allergen statistics, and pet emergency guides — free.",
        description: "Free discovery search over Ollie Reads Labels " +
            "interactive calculators, EU Annex III fragrance allergen " +
            "references, and dog/cat emergency toxicity guides (such as " +
            "xylitol / birch sugar aliases). Defaults to JSON output " +
            "('format=json') and also supports 'markdown' and 'a2ui'. " +
            "Returns matching canonical URLs, titles, summaries, and " +
            "keywords. For batch decoding 1 to 25 ingredient lists, use " +
            "olliereadslabels#v1/decode-batch ($0.002/call).",
        docsUrl: "https://olliereadslabels.com/llms.txt",
        categories: ["ingredient-safety", "web-search"],
    },
    endpoint: "/agent-search",
    request: {
        method: "GET",
        path: "/api/agent-search",
    },
    input: {
        schema: {
            queryParams: zOllieAgentSearchQueryParams.extend({
                format: zOllieAgentSearchQueryParams.shape.format.unwrap()
                    .default("json"),
            }),
        },
    },
    usage: {
        model: { kind: UsageModelKind.FREE },
    },
});
