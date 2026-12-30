import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListOutput, zTikTokPost } from "../../schema/outputs.ts";
import { zSearchVideosQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/search/videos (v2: every field TikTok returns) — billed per
 *  completed call, also when it finds nothing; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Video Search",
        summary: "Keyword search over TikTok videos with every field TikTok " +
            "returns, about 10 per page, with sort and date filters.",
        description: "Keyword search over TikTok videos (the Videos tab), " +
            "about 10 per page. Each item is TikTok's full post object, every field " +
            "TikTok returns: id, url, aweme_id, desc (caption), create_time, " +
            "statistics {play_count, digg_count, comment_count, share_count, " +
            "collect_count}, author (full user), music (full sound), video {duration, " +
            "play_addr, download_addr, cover, bit_rate}, text_extra (hashtags and " +
            "mentions), plus location, ad and AI labels, duet/stitch settings, " +
            "captions and the rest; the rest of TikTok's search card is under " +
            "search_card. Input: query (up to 200 bytes, about 66 Chinese or " +
            "Japanese characters); optional count (accepted, 1-50, but ignored), " +
            "sort_by " +
            "(relevance, most-liked, date-posted), date_posted (all-time, yesterday, " +
            "this-week, this-month, last-3-months, last-6-months), cursor for the " +
            "next page, fields=clean for a compact shape. For accounts use " +
            "unlimitedscrapers#tiktok/search-users; for hashtags " +
            "unlimitedscrapers#tiktok/hashtags.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "The cursor carries the search session but not sort_by or date_posted: " +
            "send the same values on every page.",
            "Each page is sorted on its own, so neighboring pages can overlap a " +
            "little; de-duplicate by id.",
            "Page through gently: rapid bursts of next-page calls can hit TikTok's " +
            "rate wall, which shows up as a retryable 503.",
        ],
    },
    endpoint: "/tiktok/search-keyword",
    request: { method: "GET", path: "/tiktok/search/videos" },
    input: { schema: { queryParams: zSearchVideosQueryParams } },
    /** The vendor's rate for this endpoint; the rest settle the provider's. */
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.00027 },
        },
    },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zListOutput(zTikTokPost) },
});
