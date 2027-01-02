import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zGsTiktokTiktokSearchVideosQueryParams } from "./schema/inputs.ts";

/** GET /v1/tiktok/search/videos (tiktok.search.videos): 1 Groundsocial credit per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Video Search",
        summary: "TikTok videos for a keyword, 16 a page.",
        description:
            "Search TikTok videos by keyword. Returns TikTok's own itemList " +
            "(video id, description, author, play/like/comment/share counts, " +
            "music, cover and play URLs, create time) with a cursor and hasMore " +
            "for paging.",
        docsUrl: "https://groundsocial.dev/tiktok-api",
        categories: ["tiktok"],
    },
    request: { method: "GET", path: "/tiktok/search/videos" },
    input: {
        schema: {
            queryParams: zGsTiktokTiktokSearchVideosQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
