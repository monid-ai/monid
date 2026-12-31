import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zObjectOutput, zTikTokHashtag } from "../../schema/outputs.ts";
import { zHashtagQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/hashtag (v2: every field TikTok returns) — billed per
 *  completed call, also when it finds nothing; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Hashtag",
        summary: "One TikTok hashtag with every field TikTok returns: views, " +
            "uses and id, by name or ch_id.",
        description: "Returns one TikTok hashtag: TikTok's full hashtag " +
            "(challenge) object, every field: id and cid, url, cha_name, desc, " +
            "view_count, user_count, use_count, cover and share info and the rest. " +
            "Input: hashtag name (without #) or numeric ch_id; fields=clean for a " +
            "compact shape. A name must match a hashtag exactly (case-insensitive). " +
            "For the hashtag's videos use unlimitedscrapers#tiktok/search-hashtag.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send hashtag or ch_id; one of them is required (a call with neither " +
            "returns 400, uncharged).",
            "A name with no exact match is a billed call that finds nothing " +
            "(hashtag_not_found, data null); a similar hashtag is never substituted.",
        ],
    },
    endpoint: "/tiktok/hashtag",
    request: { method: "GET", path: "/tiktok/hashtag" },
    input: { schema: { queryParams: zHashtagQueryParams } },
    /** The vendor's rate for this endpoint; the rest settle the provider's. */
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.0005 },
        },
    },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zObjectOutput(zTikTokHashtag) },
});
