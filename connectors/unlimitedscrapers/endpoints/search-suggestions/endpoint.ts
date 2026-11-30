import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSearchSuggestionsQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/search/suggestions — 9 credits ($0.0009) per call that
 *  returns data; an empty result or an error settles 0. Leaf PER_UNIT so
 *  the provider evidence can count the call 0 when the vendor's
 *  `credits_used` meter reports 0 (a zero claim alone would fall back to
 *  the fold). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Search Suggestions",
        summary: "$0.0009/call: TikTok search autocomplete suggestions for a " +
            "keyword, about 10.",
        description: "$0.0009 per call. Returns TikTok's search autocomplete " +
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
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "calls with results",
            description: "one call that returned data, $0.0009",
            consumes: { credit: "default", amount: 9 },
        },
    },
});
