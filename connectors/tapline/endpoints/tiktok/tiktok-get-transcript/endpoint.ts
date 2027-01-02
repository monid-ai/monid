import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTiktokGetTranscriptQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "TikTok Get Transcript",
        summary: "Get the transcript (subtitles) of a TikTok video.",
        description:
            "Get the transcript of a TikTok video by URL, as WEBVTT subtitles with timestamps.",
        notes: [
            "Without `language` the captions are in the video's original language.",
        ],
        docsUrl: "https://tapline.sh/docs/tiktok",
        categories: ["tiktok"],
    },
    endpoint: "/tiktok/video/transcript",
    request: { method: "GET", path: "/v1/tiktok/video/transcript" },
    input: { schema: { queryParams: zTiktokGetTranscriptQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});
