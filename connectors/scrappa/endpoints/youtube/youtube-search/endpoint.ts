import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zYoutubeSearchQueryParams } from "./schema/inputs.ts";

/** GET /youtube/search — YouTube Search. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Search",
        summary:
            "Search YouTube for videos, channels, playlists or movies with duration, views, publish time and channel.",
        description:
            "Search YouTube and get results as JSON: type (video, channel, playlist, movie), id, title, description, thumbnail, duration, view count, relative publish time, channel with its id and verification, and flags for live, short and premium. Filter by type, sort by relevance, date, rating or views, restrict by duration (short, medium, long) and publish window, set language and region, and paginate with page or the continuation token. Suited to video research, creator discovery and finding video ids for scrappa#youtube/video, scrappa#youtube/transcript and scrappa#youtube/comments.",
        docsUrl: "https://scrappa.co/docs/youtube-api/youtube_search",
        categories: ["youtube", "video-search"],
        notes: [
            "Pass `query`, `continuation` or both; a call with neither is refused before the wire. `continuation` is copied from `pagination.continuationToken` of a previous output. `limit` is 1-20 per page (default 10) and `page` is 1-10.",
            "`publishedAfter` and `publishedBefore` take any valid date string (RFC3339 recommended).",
        ],
    },
    request: { method: "GET", path: "/youtube/search" },
    input: {
        schema: {
            queryParams: z.union([
                zYoutubeSearchQueryParams.required({ query: true }),
                zYoutubeSearchQueryParams.required({ continuation: true }),
            ]).describe("Provide at least one of query or continuation."),
        },
    },
});
