import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zFunctionTranscriptionBody } from "../../schema/inputs.ts";

// `sample_rate` is the PCM hold's divisor, so its documented 16 kHz
// default is applied at the binding (design D25); WAV and M4A carry
// their own rate and Function reads that instead.
const zBody = zFunctionTranscriptionBody.extend({
    sample_rate: zFunctionTranscriptionBody.shape.sample_rate.unwrap()
        .default(16000),
});

/**
 * Transcribe: `POST /api/v1/audio/transcriptions` with
 * `model: "function/transcribe-1.2"`, pinned in `toRequest`. $0.39 an hour
 * of audio, per second, 10 seconds minimum. Usage evidence, estimate and
 * the receipt claim are the provider's.
 */
export default defineEndpoint({
    meta: {
        displayName: "Function Transcribe",
        summary:
            "Speech to text, word for word: every word as it was said, punctuated.",
        description: "Transcribe a voice recording word for word: every " +
            "word as it was said, punctuated, nothing removed or " +
            "reworded. Use it for meetings, interviews, calls and any " +
            "record where the exact words matter. Send WAV, M4A or raw " +
            "PCM as base64, up to 10 minutes. Pass the language spoken " +
            "(English if left out), and names, products and jargon in " +
            "keyterms to have them spelled exactly. $0.39 per hour of " +
            "audio, billed per second with a 10-second minimum. For " +
            "clean, ready-to-send text without fillers and false " +
            "starts, use function-voice#v1/audio/dictate.",
        docsUrl: "https://functionvoice.ai/docs/api/transcriptions",
        notes: [
            "$0.39 per hour of audio ($0.000108 a second), 10 seconds " +
            "minimum. The answer's `usage.cost` is the charge; failed " +
            "requests are free.",
        ],
    },
    endpoint: "/v1/audio/transcribe",
    request: { method: "POST", path: "/v1/audio/transcriptions" },
    input: {
        schema: { body: zBody },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                model: "function/transcribe-1.2",
            }),
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.SECOND,
            label: "seconds of audio",
            // $0.39 an hour, Function's published price
            // (https://functionvoice.ai/api/v1/models, 2026-11-30).
            consumes: { credit: "default", amount: 0.39 / 3600 },
        },
    },
});
