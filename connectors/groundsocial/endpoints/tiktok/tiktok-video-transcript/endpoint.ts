import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zGsTiktokTiktokVideoTranscriptPathParams,
    zGsTiktokTiktokVideoTranscriptQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/tiktok/videos/{id}/transcript (tiktok.video.transcript): 1 Groundsocial credit per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Video Transcript",
        summary:
            "What is said in a TikTok video, from its caption track: WebVTT, text and timed segments.",
        description:
            "The spoken-word transcript of one TikTok video by id or URL, as " +
            "plain text plus timed segments, in the requested language when " +
            "TikTok has it. Useful for summarising or searching what creators " +
            "actually say.",
        docsUrl: "https://groundsocial.dev/tiktok-api",
        categories: ["tiktok"],
    },
    request: { method: "GET", path: "/tiktok/videos/{id}/transcript" },
    input: {
        schema: {
            pathParams: zGsTiktokTiktokVideoTranscriptPathParams,
            queryParams: zGsTiktokTiktokVideoTranscriptQueryParams,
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
