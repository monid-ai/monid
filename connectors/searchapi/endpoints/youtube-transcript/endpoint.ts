import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=youtube_transcripts`: YouTube transcript. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Video Transcript",
        summary: "Get a YouTube video's transcript as timed text segments.",
        description:
            "Get a YouTube video's transcript as timed text segments by " +
            "`video_id`, in the language you ask for when the video has it. Use " +
            "for summarizing or quoting a video without watching it.",
        docsUrl: "https://www.searchapi.io/docs/youtube-transcripts",
        categories: ["youtube"],
    },
    endpoint: "/youtube/transcript",
    request: { method: "GET", path: "/search" },
    input: {
        schema: { queryParams: zQuery },
        /** Pin the engine selector to `youtube_transcripts`. */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: {
                ...data.input.queryParams,
                engine: "youtube_transcripts",
            },
        }),
    },
});
