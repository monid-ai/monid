import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zGsYoutubeYoutubeSearchQueryParams } from "./schema/inputs.ts";

/** GET /v1/youtube/search (youtube.search.videos): 1 Groundsocial credit per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Search",
        summary:
            "Search YouTube: videos, Shorts, channels or playlists, with sort, date, duration and feature filters.",
        description:
            "Search YouTube videos, Shorts, channels, playlists or movies, sorted " +
            "by relevance, popularity, date or rating, with upload-date, " +
            "duration, feature, region and language filters and an `after` " +
            "cursor. Returns YouTube Data API style resources. Set details=true " +
            "for full statistics on each video.",
        docsUrl: "https://groundsocial.dev/youtube-api",
        categories: ["youtube"],
    },
    request: { method: "GET", path: "/youtube/search" },
    input: {
        schema: {
            queryParams: zGsYoutubeYoutubeSearchQueryParams,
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
