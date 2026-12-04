import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zGsYoutubeYoutubeVideoTranscriptPathParams,
    zGsYoutubeYoutubeVideoTranscriptQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/youtube/videos/{id}/transcript (youtube.video.transcript): 2 Groundsocial credits per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Video Transcript",
        summary:
            "A YouTube video\u2019s transcript: timestamped segments and full text, in a chosen language.",
        description:
            "The transcript of a YouTube video by id or URL: full text plus timed " +
            "segments, the language, and whether captions were auto-generated or " +
            "translated. Pick a language with `language`, or original_audio=true " +
            "for the spoken language.",
        docsUrl: "https://groundsocial.dev/youtube-api",
        categories: ["youtube"],
    },
    request: { method: "GET", path: "/youtube/videos/{id}/transcript" },
    input: {
        schema: {
            pathParams: zGsYoutubeYoutubeVideoTranscriptPathParams,
            queryParams: zGsYoutubeYoutubeVideoTranscriptQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 2 },
        },
    },
});
