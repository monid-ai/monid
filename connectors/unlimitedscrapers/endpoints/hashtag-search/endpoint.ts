import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zHashtagSearchQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/hashtag/search — 1 UnlimitedScrapers credit per successful call
 *  (leaf PER_CALL; the provider's consolidate claims `credits_used`). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Hashtag Search",
        summary: "$0.0005/call: TikTok hashtags matching a keyword, with ids " +
            "and view counts.",
        description:
            "$0.0005 per call. Returns TikTok hashtags matching a query, " +
            "up to 30 per page, each with id, name, desc, view_count, " +
            "user_count and use_count (the id is the ch_id other hashtag " +
            "endpoints take). Input: query (a leading # is ignored); " +
            "optional count (1-30, default 30) and cursor. For one " +
            "hashtag by name use unlimitedscrapers#tiktok/hashtag.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "TikTok ends the list at about 300 results (fewer for narrow " +
            "queries). Later pages can repeat a few hashtags; " +
            "de-duplicate by id.",
        ],
    },
    request: { method: "GET", path: "/tiktok/hashtag/search" },
    input: { schema: { queryParams: zHashtagSearchQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "calls",
            description: "one successful call, $0.0005",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
