import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTelnyxSpeechToTextBody } from "./schema/inputs.ts";

/**
 * Telnyx speech-to-text, `POST /v2/ai/audio/transcriptions`, one blocking
 * call: Telnyx downloads `file_url` and answers `{text, duration,
 * segments}` (no `data` envelope, so the provider's `fromResponse` passes
 * it through). Both models bill at one rate, so one leaf PER_UNIT line in
 * seconds, settled from `duration`.
 */
export default defineEndpoint({
    meta: {
        displayName: "Telnyx Speech to Text",
        summary: "Transcribe an audio file from a link with Whisper, " +
            "billed per second of audio.",
        description: "Transcribe a recording from a public link and get " +
            "the text, the length in seconds and the segments, in one " +
            "synchronous call. Use `distil-whisper/distil-large-v2` for " +
            "English with timestamped segments, or " +
            "`openai/whisper-large-v3-turbo` for other languages. $0.003 " +
            "per minute of audio, counted in seconds. Suited for " +
            "voicemails, meetings, podcasts and calls. Does not label " +
            "speakers, translate, stream, or take an uploaded file.",
        docsUrl:
            "https://developers.telnyx.com/api-reference/audio/transcribe-speech-to-text",
        categories: ["speech"],
        notes: [
            "`file_url` must serve the file itself: a redirect, a missing " +
            "file or a file over 100 MB answers 400, and a file that is " +
            "not audio answers 422. None of them bills.",
            "A 70-minute recording took about 1.5 minutes on " +
            "`distil-whisper/distil-large-v2` and 3 minutes on " +
            "`openai/whisper-large-v3-turbo`. The call stops after 5 " +
            "minutes, so split recordings over 2 hours.",
            "The length is not known before the run, so 2 hours ($0.36) " +
            "are reserved and the run settles on the real length.",
            "Several calls within a few seconds can answer 429, which " +
            "bills nothing; wait a few seconds and send it again.",
        ],
    },
    request: { method: "POST", path: "/ai/audio/transcriptions" },
    // A 70-minute recording took 171 s on Whisper turbo (2026-12-30), so
    // the provider's 30 s would cut off anything past about 10 minutes.
    timeouts: { requestMs: 300_000, runMs: 300_000 },
    input: {
        schema: {
            // `response_format` is pinned: the default, `json`, carries no
            // `duration` and could not be settled.
            body: zTelnyxSpeechToTextBody.extend({
                response_format: zTelnyxSpeechToTextBody.shape
                    .response_format.unwrap().default("verbose_json"),
            }),
        },
    },
    usage: {
        /** $0.003 per minute, written per second because Telnyx counts
         *  seconds: the "Inference speech to text using a large model tier
         *  from a file source - amount is per minute" row of
         *  https://api.telnyx.com/v2/pricing/products/voice-ai (read
         *  2026-12-30). The row does not name its models; Telnyx's usage
         *  records for both models show the large tier and this rate
         *  (checked 2026-12-30). The row starts after 60 free minutes per
         *  Telnyx account, which one call cannot see, so every second is
         *  counted at the paid rate. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.SECOND,
            label: "seconds of audio",
            description: "seconds of audio transcribed ($0.003 / minute)",
            consumes: { credit: "default", amount: 0.00005 },
        },
        /** The recording's length is not readable before the run, so the
         *  promise is the longest one the 300 s request can carry: about 2
         *  hours at the slower model's measured speed, 24 seconds of audio
         *  per second (2026-12-30). */
        estimate: () => ({ counts: { SECOND: 7200 } }),
        /** Telnyx bills whole seconds, rounded to the nearest: 1,109.64 s
         *  was billed as 1,110 and 4,213.33 s as 4,213 (2026-12-30).
         *  Strict: a 200 without a text or a length fails loud. Silence is
         *  an empty text, so it passes. */
        evidence: ({ data, utils }) => {
            if (typeof utils.json.get(data.output, "$.text") !== "string") {
                throw new Error("telnyx transcription answered without text");
            }
            return {
                counts: {
                    SECOND: Math.round(
                        utils.json.num(data.output, "$.duration"),
                    ),
                },
            };
        },
    },
});
