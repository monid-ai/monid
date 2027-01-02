import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSuggestQuery } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "DataRoute Search Suggestions",
        summary: "Expand a seed query into localized autocomplete suggestions.",
        description:
            "Find related phrases before running a full web search. Set gl for the country and hl for the language. Read data.suggestions for the phrases and data.captured_at for the capture time. Suggestions may be empty and carry no search volume or ranking data.",
        docsUrl: "https://dataroute.dev/docs/api-contract",
        categories: ["web-search"],
    },
    request: { method: "GET", path: "/v1/search/suggest" },
    input: {
        schema: {
            queryParams: zSuggestQuery.extend({
                gl: zSuggestQuery.shape.gl.unwrap().default("us"),
                hl: zSuggestQuery.shape.hl.unwrap().default("en"),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "suggestion request",
            consumes: { credit: "default", amount: 0.0005 },
        },
    },
});
