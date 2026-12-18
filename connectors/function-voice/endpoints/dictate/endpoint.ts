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
 * Dictate: `POST /api/v1/audio/transcriptions` with
 * `model: "function/dictate-1.2"`, pinned in `toRequest`. $0.49 an hour
 * of audio, per second, 10 seconds minimum. Usage evidence, estimate and
 * the receipt claim are the provider's.
 */
export default defineEndpoint({
    meta: {
        displayName: "Function Dictate",
        summary:
            "Speech to polished, ready-to-send text: fillers gone, self-corrections resolved, lists laid out.",
        description: "Turn a voice recording into the text the speaker " +
            "meant to write. Dictate removes fillers (um, uh, you know) " +
            'and false starts, resolves self-corrections ("Tuesday, no, ' +
            'Wednesday" becomes Wednesday), lays out lists and ' +
            "paragraphs, and keeps the speaker's own words and voice; it " +
            "does not summarize or answer what was said. Use it for " +
            "voice notes, messages, emails and prompts spoken by a " +
            "person. Send WAV, M4A or raw PCM as base64, up to 10 " +
            "minutes. Writes in the language spoken; pass names, " +
            "products and jargon in keyterms to have them spelled " +
            "exactly. $0.49 per hour of audio, billed per second with a " +
            "10-second minimum. For a verbatim record of every word, " +
            "use function-voice#v1/audio/transcribe.",
        docsUrl: "https://functionvoice.ai/docs/api/transcriptions",
        notes: [
            "$0.49 per hour of audio ($0.000136 a second), 10 seconds " +
            "minimum. The answer's `usage.cost` is the charge; failed " +
            "requests are free.",
        ],
    },
    endpoint: "/v1/audio/dictate",
    request: { method: "POST", path: "/v1/audio/transcriptions" },
    input: {
        schema: { body: zBody },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                model: "function/dictate-1.2",
            }),
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.SECOND,
            label: "seconds of audio",
            // $0.49 an hour, Function's published price
            // (https://functionvoice.ai/api/v1/models, 2026-11-30).
            consumes: { credit: "default", amount: 0.49 / 3600 },
        },
    },
});
