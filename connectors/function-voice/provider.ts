import { defineProvider, presets } from "@shared/core";

/**
 * Function (functionvoice.ai) — speech to text for agents. One route,
 * `POST https://functionvoice.ai/api/v1/audio/transcriptions`, one
 * `fn_live_` key sent as `Authorization: Bearer`, billed in US dollars
 * per second of audio.
 *
 * The route serves two models, so the catalog has two endpoints on it,
 * each pinning its own `model` in `toRequest` (one
 * public identity per model): `function-voice#v1/audio/dictate` and
 * `function-voice#v1/audio/transcribe`. Not mirrored: the WebSocket
 * stream on the same path (the engine is request/response), the
 * multipart form of the POST (JSON carries the same fields),
 * `GET /models` and `GET /key` (the key's own spend and limits: the
 * platform's account, not the caller's).
 *
 * Billing (design D2): every 200 carries Function's own receipt,
 * `usage: {seconds, cost}`, with `cost` in dollars. The provider
 * consolidate claims `cost` and takes the receipt out of the output; the
 * per-second rates pinned on each endpoint are the cross-check.
 */
export default defineProvider({
    name: "function-voice",
    meta: {
        displayName: "Function",
        summary:
            "Turn a voice recording into polished, ready-to-send text, or a word-for-word transcript.",
        description: "Speech to text from Function, the voice keyboard. " +
            "Send a recording (WAV, M4A or raw PCM, up to 10 minutes and " +
            "24 MB, base64 in the body) and get its text back. Dictate " +
            "returns polished text the way a person meant to write it: " +
            "fillers and false starts gone, self-corrections resolved, " +
            "lists and paragraphs laid out, in the speaker's own voice. " +
            "Transcribe returns every word as it was said, punctuated. " +
            "Both write in the language spoken and spell the names and " +
            "terms passed in keyterms exactly. Billed per second of " +
            "audio, 10 seconds minimum; a failed request costs nothing.",
        homepageUrl: "https://functionvoice.ai",
        docsUrl: "https://functionvoice.ai/docs/api",
        categories: ["speech"],
        notes: [
            "Audio goes inline as base64 in input_audio.data; there is " +
            "no URL input. Up to 10 minutes and 24 MB per request; " +
            "longer audio answers 413 payload_too_large.",
            "A request takes a few seconds for a short clip and longer " +
            "for a long one; there is no streaming on this surface.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://functionvoice.ai/api" },
    /** Ten minutes of audio is the most one request may carry; two
     *  minutes leaves room for the longest. */
    timeouts: { requestMs: 120_000, runMs: 130_000 },
    usage: {
        /** One pool, US dollars: Function prices per hour of audio in
         *  dollars and answers each request's charge in dollars (the
         *  exa / keenable posture). */
        credits: { default: { label: "US dollars" } },
        /** Function's own claim (design D27): every 200 carries
         *  `usage: {seconds, cost}`, `cost` in dollars, at least 10
         *  seconds at the model's hourly price. Pluck the receipt out of
         *  the payload and claim its `cost`; when it is absent the
         *  derived fold settles. */
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(data.output, "$.usage");
            const cost = value === undefined
                ? undefined
                : utils.json.optionalNum(value, "$.cost");
            return {
                credits: { ...(cost !== undefined ? { default: cost } : {}) },
                output: rest,
            };
        },
        /** The seconds billed: the recording's length off the receipt,
         *  floored at Function's 10-second minimum. Read on the raw
         *  envelope, so the receipt is still there. */
        evidence: ({ data, utils }) => ({
            counts: {
                SECOND: Math.max(
                    utils.json.num(data.output, "$.usage.seconds"),
                    10,
                ),
            },
        }),
        /** The hold, deduced from the audio itself (design D3): raw PCM
         *  from its byte count and `sample_rate`; WAV from its own
         *  header (byte rate and data size); anything else, M4A in
         *  practice, at the 10-minute most a request may carry, since
         *  its length is in a box that can sit at the end of the file.
         *  The format is read from the bytes, as Function reads it, not
         *  from `format`. Floored at the 10-second minimum. */
        estimate: ({ data, utils }) => {
            const body = data.input.body ?? {};
            const clean = utils.json.str(body, "$.input_audio.data")
                .replace(/[^A-Za-z0-9+/]/g, "");
            const bytes = Math.floor((clean.length * 3) / 4);
            const alphabet =
                "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
            // One decoded byte, read straight off the base64: byte k sits
            // in the four characters at floor(k / 3) * 4.
            const byte = (k: number) => {
                const at = Math.floor(k / 3) * 4;
                if (k < 0 || at + 4 > clean.length) return 0;
                const n = alphabet.indexOf(clean[at]) * 262144 +
                    alphabet.indexOf(clean[at + 1]) * 4096 +
                    alphabet.indexOf(clean[at + 2]) * 64 +
                    alphabet.indexOf(clean[at + 3]);
                return Math.floor(n / 256 ** (2 - (k % 3))) % 256;
            };
            const tag = (at: number) =>
                String.fromCharCode(
                    byte(at),
                    byte(at + 1),
                    byte(at + 2),
                    byte(at + 3),
                );
            const u32 = (at: number) =>
                byte(at) + byte(at + 1) * 256 + byte(at + 2) * 65536 +
                byte(at + 3) * 16777216;
            let seconds = 600;
            if (tag(0) === "RIFF" && tag(8) === "WAVE") {
                // Walk the chunks to `data`; a recorder may put padding
                // chunks (JUNK, FLLR, LIST) before it.
                let at = 12;
                let byteRate = 0;
                for (let n = 0; n < 64 && at + 8 <= bytes; n++) {
                    const id = tag(at);
                    const size = u32(at + 4);
                    if (id === "fmt ") byteRate = u32(at + 16);
                    if (id === "data") {
                        const rest = bytes - at - 8;
                        const length = size > 0 && size < 4294967295
                            ? Math.min(size, rest)
                            : rest;
                        if (byteRate > 0) seconds = length / byteRate;
                        break;
                    }
                    at += 8 + size + (size % 2);
                }
            } else if (tag(4) !== "ftyp") {
                const rate = utils.json.num(body, "$.sample_rate");
                seconds = (bytes - (bytes % 2)) / (2 * rate);
            }
            return {
                counts: { SECOND: Math.min(600, Math.max(10, seconds)) },
            };
        },
    },
});
