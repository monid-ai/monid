import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zVideoQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/video — 1 UnlimitedScrapers credit per successful call
 *  (leaf PER_CALL; the provider's consolidate claims `credits_used`). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Video",
        summary:
            "$0.0005/call: one TikTok video's caption, stats, author and " +
            "music, by video_id or URL.",
        description:
            "$0.0005 per call. Returns one TikTok video: id, caption " +
            "(desc), create_time, stats {views, likes, comments, shares, " +
            "saves}, author {user_id, username, nickname, sec_uid, " +
            "verified, avatar}, music {id, title, author}, hashtags, " +
            "duration_ms, cover, is_pinned, region and url. Input: " +
            "numeric video_id or the full video URL (vm.tiktok.com short " +
            "links work). For its comments use " +
            "unlimitedscrapers#tiktok/video/comments; for a creator's " +
            "videos use unlimitedscrapers#tiktok/user/posts.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send video_id or url; one of them is required (a call with " +
            "neither returns 400, uncharged).",
        ],
    },
    request: { method: "GET", path: "/tiktok/video" },
    input: { schema: { queryParams: zVideoQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "calls",
            description: "one successful call, $0.0005",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
