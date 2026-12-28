import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zYoutubeGetSubtitlesPathParams,
    zYoutubeGetSubtitlesQueryParams,
} from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "YouTube Get Subtitles",
        summary:
            "Get subtitles for a video in the requested language and format.",
        description:
            "Get subtitles for a video in the requested language and format.",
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
