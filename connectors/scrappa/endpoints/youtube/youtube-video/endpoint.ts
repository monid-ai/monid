import { defineEndpoint } from "@shared/core";
import { zYoutubeVideoQueryParams } from "./schema/inputs.ts";

/** GET /youtube/video — YouTube Video Details. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Video Details",
        summary:
            "Get one YouTube video's title, description, views, likes, channel, tags, chapters and caption languages.",
        description:
            "Get the full record of a YouTube video by its id: title, description, thumbnail, duration, view count, like count, publish and upload dates, the channel with subscriber count and verification, hashtags, keywords, category, live and premium flags, region availability, available caption languages and chapters. Suited to video analytics, content research and enrichment of a list of video ids. For the spoken words use scrappa#youtube/transcript, for viewer reactions scrappa#youtube/comments.",
        docsUrl: "https://scrappa.co/docs/youtube-api/youtube_video",
        categories: ["youtube"],
        notes: [
            "`video_id` is the 11-character id from the URL (`youtube.com/watch?v=<id>`). An unavailable video answers 404 and is free.",
            "`videoId` is an accepted vendor alias of `video_id` and is not mirrored here.",
        ],
    },
    request: { method: "GET", path: "/youtube/video" },
    input: {
        schema: {
            queryParams: zYoutubeVideoQueryParams,
        },
    },
});
