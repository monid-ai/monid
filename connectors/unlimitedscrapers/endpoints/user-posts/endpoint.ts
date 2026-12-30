import { defineEndpoint } from "@shared/core";
import { zListOutput, zTikTokPost } from "../../schema/outputs.ts";
import { zUserPostsQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/user/posts (v2: every field TikTok returns) — billed per
 *  completed call, also when it finds nothing; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Posts",
        summary: "A TikTok creator's public videos with every field TikTok " +
            "returns, newest first, by username or user_id.",
        description: "Returns a TikTok creator's public videos and photo " +
            "posts, newest first, up to 35 per page. Each item is TikTok's full post " +
            "object, every field TikTok returns: id, url, aweme_id, desc (caption), " +
            "create_time, statistics {play_count, digg_count, comment_count, " +
            "share_count, collect_count}, author (full user), music (full sound), " +
            "video {duration, play_addr, download_addr, cover, bit_rate}, text_extra " +
            "(hashtags and mentions), plus location, ad and AI labels, duet/stitch " +
            "settings, captions and the rest. Input: username (handle without @) or " +
            "numeric user_id; optional sec_user_id, count (1-35, default 30), " +
            "cursor for the next page, fields=clean for a compact shape. For one " +
            "video by id or URL use " +
            "unlimitedscrapers#tiktok/video; for follower counts and bio use " +
            "unlimitedscrapers#tiktok/profile.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send username or user_id; one of them is required (a call with neither " +
            "returns 400, uncharged).",
            "A private or missing account, or one whose posts TikTok hides from " +
            "signed-out viewers, is a billed call with no data (account_private, " +
            "account_deactivated or posts_hidden; the message names the reason).",
        ],
    },
    endpoint: "/tiktok/profile-videos",
    request: { method: "GET", path: "/tiktok/user/posts" },
    input: { schema: { queryParams: zUserPostsQueryParams } },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zListOutput(zTikTokPost) },
});
