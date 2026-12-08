import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInstagramTranscriptQueryParams } from "./schema/inputs.ts";

/** GET /v1/instagram/transcript: timed transcript of a public reel or video. */
export default defineEndpoint({
    meta: {
        displayName: "Instagram Reels Transcript",
        summary: "Returns the timed transcript of a public Instagram reel " +
            "or video post, from its link or shortcode.",
        description: "Returns the timed transcript of a public Instagram " +
            "reel or video post, from its link or shortcode. Each " +
            "segment has its start and end time, and text holds the " +
            "whole transcript. Instagram shows no captions logged out, " +
            "so transcripts are speech-to-text on the post's audio, with " +
            "the spoken language detected.",
        docsUrl: "https://socialtap.dev/docs/reference/instagram/transcript/",
        categories: ["instagram"],
        notes: [
            "Costs 1 credit when the transcript comes from captions. Media " +
            "without captions is transcribed from its audio at 2 credits " +
            "plus 2 per started minute: automatically up to 3 minutes, " +
            "longer only with transcribe_audio=true. meta.source says " +
            "which (captions or asr); max_credits caps the charge.",
            "Image posts and videos over the length limit return " +
            "invalid_input.",
            "A video without speech returns no_transcript, as does music " +
            "or noise that speech-to-text would turn into stray phrases.",
        ],
    },
    request: { method: "GET", path: "/v1/instagram/transcript" },
    input: { schema: { queryParams: zInstagramTranscriptQueryParams } },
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
