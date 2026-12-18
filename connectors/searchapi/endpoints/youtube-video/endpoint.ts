import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=youtube_video`: YouTube video details. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Video Details",
        summary: "Get a YouTube video's title, description, views and likes.",
        description:
            "Get one YouTube video's title, description, channel, views, likes, " +
            "publish date and chapters by `video_id`. Use " +
            "`searchapi#youtube/transcript` for what is said in it.",
        docsUrl: "https://www.searchapi.io/docs/youtube-video",
        categories: ["youtube"],
    },
    endpoint: "/youtube/video",
    request: { method: "GET", path: "/search" },
    input: {
        schema: { queryParams: zQuery },
        /** Pin the engine selector to `youtube_video`. */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: { ...data.input.queryParams, engine: "youtube_video" },
        }),
    },
});
