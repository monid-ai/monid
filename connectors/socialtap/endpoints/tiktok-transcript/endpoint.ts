import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTiktokTranscriptQueryParams } from "./schema/inputs.ts";

/** GET /v1/tiktok/transcript: timed transcript from captions or the audio. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Transcript",
        summary: "Returns the timed transcript of a public TikTok video " +
            "from its link or ID, read from its captions or, when it has " +
            "none, its audio.",
        description: "Returns the timed transcript of a public TikTok " +
            "video from its link or ID, read from its captions or, when " +
            "it has none, its audio. You get the creator's edited " +
            "captions, TikTok's auto-captions, or TikTok's own " +
            "translation when lang asks for another language. Each " +
            "segment has its start and end time, and text holds the " +
            "whole transcript.",
        docsUrl: "https://socialtap.dev/docs/reference/tiktok/transcript/",
        categories: ["tiktok"],
        notes: [
            "Costs 1 credit when the transcript comes from captions. Media " +
            "without captions is transcribed from its audio at 2 credits " +
            "plus 2 per started minute: automatically up to 3 minutes, " +
            "longer only with transcribe_audio=true. meta.source says " +
            "which (captions or asr); max_credits caps the charge.",
            "Photo posts have no audio and return no_transcript.",
            "A video with licensed music and no speech can return the " +
            "song's lyrics.",
        ],
    },
    request: { method: "GET", path: "/v1/tiktok/transcript" },
    input: { schema: { queryParams: zTiktokTranscriptQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per request. */
            consumes: { credit: "default", amount: 1 },
        },
    },
    /** Speech-to-text of media without captions takes longer than
     *  a read: up to four minutes for an hour of audio. */
    timeouts: { requestMs: 300_000, runMs: 300_000 },
});
