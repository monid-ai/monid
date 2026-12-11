import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zHashtagQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/hashtag — 9 credits ($0.0009) per call that
 *  returns data; an empty result or an error settles 0. Leaf PER_UNIT so
 *  the provider evidence can count the call 0 when the vendor's
 *  `credits_used` meter reports 0 (a zero claim alone would fall back to
 *  the fold). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Hashtag",
        summary: "$0.0009/call: one TikTok hashtag's views, uses and id, by " +
            "name or ch_id.",
        description:
            "$0.0009 per call. Returns one TikTok hashtag: id, name, " +
            "desc, view_count, user_count and use_count. Input: hashtag " +
            "name (without #) or numeric ch_id. A name must match a " +
            "hashtag exactly (case-insensitive). For the " +
            "hashtag's videos use " +
            "unlimitedscrapers#tiktok/hashtag/videos.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send hashtag or ch_id; one of them is required (a call with " +
            "neither returns 400, uncharged).",
            "A name with no exact match returns 404 not_found, " +
            "uncharged; a similar hashtag is never substituted.",
        ],
    },
    request: { method: "GET", path: "/tiktok/hashtag" },
    input: { schema: { queryParams: zHashtagQueryParams } },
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
