import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=youtube`: YouTube search. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Search Results",
        summary:
            "Search YouTube and return videos with channel, views and publish " +
            "date.",
        description:
            "Search YouTube and get videos with title, channel, views, length, " +
            "publish date and thumbnail. Feed a result's id to " +
            "`searchapi#youtube/video` for details or " +
            "`searchapi#youtube/transcript` for the spoken text.",
        docsUrl: "https://www.searchapi.io/docs/youtube",
        categories: ["youtube", "video-search"],
    },
    endpoint: "/youtube/search",
    request: { method: "GET", path: "/search" },
    input: {
        schema: { queryParams: zQuery },
        /** Pin the engine selector to `youtube`. */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: { ...data.input.queryParams, engine: "youtube" },
        }),
    },
});
