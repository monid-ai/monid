import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zYoutubeTranscriptQueryParams } from "./schema/inputs.ts";

/** GET /v1/youtube/transcript: timed transcript from captions or audio. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Transcript",
        summary: "Returns the timed transcript of a public YouTube video, " +
            "short or live replay, from its captions or, when it has " +
            "none, from its audio.",
        description: "Returns the timed transcript of a public YouTube " +
            "video, short or live replay, from its captions or, when it " +
            "has none, from its audio. Each segment has its start and " +
            "end time, and text holds the whole transcript.",
        docsUrl: "https://socialtap.dev/docs/reference/youtube/transcript/",
        categories: ["youtube"],
        notes: [
            "Costs 1 credit when the transcript comes from captions. Media " +
            "without captions is transcribed from its audio at 2 credits " +
            "plus 2 per started minute: automatically up to 3 minutes, " +
            "longer only with transcribe_audio=true. meta.source says " +
            "which (captions or asr); max_credits caps the charge.",
            "The creator's captions win over auto-generated ones; " +
            "is_auto_generated says which you got.",
            "For some videos without captions YouTube withholds the audio, " +
            "and speech-to-text returns no_transcript.",
            "Private, members-only, rental, region-locked and " +
            "age-restricted videos return private_or_unavailable.",
            "A scheduled stream, or one whose recording isn't available, " +
            "returns no_transcript.",
        ],
    },
    request: { method: "GET", path: "/v1/youtube/transcript" },
    input: { schema: { queryParams: zYoutubeTranscriptQueryParams } },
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
