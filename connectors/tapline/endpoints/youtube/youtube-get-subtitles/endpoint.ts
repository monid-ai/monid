import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zYoutubeGetSubtitlesPathParams,
    zYoutubeGetSubtitlesQueryParams,
} from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "YouTube Get Subtitles",
        summary: "Get the transcript (subtitles) of a YouTube video.",
        description:
            "Get the transcript of a YouTube video by video ID, as subtitles in the language and format you choose, with the video's title, channel and views.",
        docsUrl: "https://tapline.sh/docs/youtube",
        categories: ["youtube"],
    },
    endpoint: "/youtube/videos/{video_id}/subtitles",
    request: { method: "GET", path: "/v1/youtube/videos/{video_id}/subtitles" },
    input: {
        schema: {
            pathParams: zYoutubeGetSubtitlesPathParams,
            queryParams: zYoutubeGetSubtitlesQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 2 },
        },
    },
});
