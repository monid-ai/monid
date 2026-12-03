import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zHashtagSearchQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/hashtag/search — 9 credits ($0.0009) per call that
 *  returns data; an empty result or an error settles 0. Leaf PER_UNIT so
 *  the provider evidence can count the call 0 when the vendor's
 *  `credits_used` meter reports 0 (a zero claim alone would fall back to
 *  the fold). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Hashtag Search",
        summary: "$0.0009/call: TikTok hashtags matching a keyword, with ids " +
            "and view counts.",
        description:
            "$0.0009 per call. Returns TikTok hashtags matching a query, " +
            "up to 30 per page, each with id, name, desc, view_count, " +
            "user_count and use_count (the id is the ch_id other hashtag " +
            "endpoints take). Input: query (a leading # is ignored); " +
            "optional count (1-30, default 30) and cursor. For one " +
            "hashtag by name use unlimitedscrapers#tiktok/hashtag.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "TikTok answers with fuzzy matches, so even an unusual " +
            "keyword usually returns hashtags and is billed; only an " +
            "empty list costs 0.",
            "TikTok ends the list at about 300 results (fewer for narrow " +
            "queries). Later pages can repeat a few hashtags; " +
            "de-duplicate by id.",
        ],
    },
    request: { method: "GET", path: "/tiktok/hashtag/search" },
    input: { schema: { queryParams: zHashtagSearchQueryParams } },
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
