import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zHashtagQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/hashtag — 1 UnlimitedScrapers credit per successful call
 *  (leaf PER_CALL; the provider's consolidate claims `credits_used`). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Hashtag",
        summary: "$0.0005/call: one TikTok hashtag's views, uses and id, by " +
            "name or ch_id.",
        description:
            "$0.0005 per call. Returns one TikTok hashtag: id, name, " +
            "desc, view_count, user_count and use_count. Input: hashtag " +
            "name (without #) or numeric ch_id. A name is matched " +
            "exactly, else the top search result is used. For the " +
            "hashtag's videos use " +
            "unlimitedscrapers#tiktok/hashtag/videos.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send hashtag or ch_id; one of them is required (a call with " +
            "neither returns 400, uncharged).",
        ],
    },
    request: { method: "GET", path: "/tiktok/hashtag" },
    input: { schema: { queryParams: zHashtagQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "calls",
            description: "one successful call, $0.0005",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
