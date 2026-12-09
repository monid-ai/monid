import { defineEndpoint } from "@shared/core";
import { zTiktokFeedSearchQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/feed/search — TikTok Video Search. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Video Search",
        summary:
            "Search TikTok videos by keyword, with region, publish-time and sort filters, and get captions, authors and counts.",
        description:
            "Search public TikTok videos by keywords: video ID, caption, author, cover, duration, music, hashtags and the play, like, comment and share counts, with optional region (such as US or JP), publish-time and sort filters and paging by cursor. Suited to trend discovery, topic research, hashtag and product monitoring. For accounts instead of videos use scrappa#tiktok/user/search.",
        docsUrl: "https://scrappa.co/docs/tiktok/tiktok_feed_search",
        categories: ["tiktok", "video-search"],
        notes: [
            "`keywords` is required. `region` is a country code such as `US`. `publish_time` and `sort_type` are passed to TikTok as integers (see the vendor docs for the values). The cursor in the response is opaque: pass it back unchanged to the same endpoint to get the next page. It is a number here, and `cursor` takes the number as it is.",
        ],
    },
    request: { method: "GET", path: "/tiktok/feed/search" },
    input: {
        schema: {
            queryParams: zTiktokFeedSearchQueryParams,
        },
    },
});
