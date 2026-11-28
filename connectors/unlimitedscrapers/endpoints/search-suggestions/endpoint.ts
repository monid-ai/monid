import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSearchSuggestionsQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/search/suggestions — 1 UnlimitedScrapers credit per successful call
 *  (leaf PER_CALL; the provider's consolidate claims `credits_used`). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Search Suggestions",
        summary: "$0.0005/call: TikTok search autocomplete suggestions for a " +
            "keyword, about 10.",
        description: "$0.0005 per call. Returns TikTok's search autocomplete " +
            "suggestions for a query, about 10, each with text, position, " +
            "language and score. Input: query. Use it to expand a seed " +
            "keyword into what TikTok users actually search, then run " +
            "unlimitedscrapers#tiktok/search/videos on the results.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "One page only: has_more is always false.",
        ],
    },
    request: { method: "GET", path: "/tiktok/search/suggestions" },
    input: { schema: { queryParams: zSearchSuggestionsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "calls",
            description: "one successful call, $0.0005",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
