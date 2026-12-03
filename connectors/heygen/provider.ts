import { defineProvider, presets } from "@shared/core";

/**
 * HeyGen (heygen.com) — the `/v3/models` surface: HeyGen Video 1 (text,
 * image and reference to video), HeyGen Voice 1 (text to speech, speech to
 * speech, instant voice clones) and HeyGen Decision 1. One host, one
 * `X-Api-Key` header. Ten endpoints and one resource, ported from
 * monid-services `adaptors/heygen`; the two Avatar 6 endpoints stay there
 * (they measure the caller's audio before submitting, which a hook cannot
 * do).
 *
 * BILLING: the key draws US dollars, so the pool is dollars. The account
 * is usage-based: HeyGen's request log labels each charge `credits` and
 * the amounts are the dollar rates. Every amount in this connector is
 * HeyGen's LIST rate. The video, reference-to-video and text-to-speech
 * rates are HeyGen's notice of the rates in force from 2026-12-02 (Linear
 * MON-773). The reference image and speech-to-speech rates are as the v1
 * adaptor carried them on 2026-11-20, from HeyGen's platform price table
 * (platform.heygen.com/pricing, sign-in required), and Decision is the
 * rate in force from 2026-12-01. HeyGen's public documentation states no
 * unit price; design D10 says which rates a receipt has confirmed. Rates
 * are per unit, never per block: `every` folds as
 * `ceil(quantity / every) x amount`, which would bill 41 seconds of
 * speech as a whole minute.
 *
 * NO `usage.consolidate`: no response carries a charge. Video reports
 * seconds, speech a duration and Decision a token count, and those are
 * evidence. The derived fold is the bill, and `provider.test.ts` holds
 * every rate as a literal.
 *
 * NO provider lifecycle: a provider hook falls through to every endpoint,
 * including the declarative voice list and Decision. Each endpoint that
 * needs one authors its own.
 *
 * TENANCY: one HeyGen workspace sits behind the key. `/voices` always
 * sends `type=public` (HeyGen's default lists the workspace's own voices,
 * which are every caller's clones), and a `voice_id` reaches HeyGen only
 * through `schema/voice-gate.ts`.
 *
 * Timeouts mirror the v1 endpoint-execution config (60 s request, 120 s
 * run); video and speech state their own.
 */
export default defineProvider({
    name: "heygen",
    meta: {
        displayName: "HeyGen",
        summary: "Video with sound, expressive speech, voice clones, and " +
            "typed judgments from HeyGen's own models.",
        description: "HeyGen's own models. HeyGen Video 1: text, image or " +
            "reference to video with generated sound in every clip, up " +
            "to 2k, billed per second. HeyGen Voice 1: text to speech and " +
            "speech to speech with public voices or instant clones of " +
            "your own recording, billed per character or per second. " +
            "HeyGen Decision 1: typed yes/no, choice and score answers " +
            "about text, images, video and audio, billed per input " +
            "token. Video and speech outputs are links to download. " +
            "HeyGen's avatar library, digital twins and streaming speech " +
            "are not offered here.",
        homepageUrl: "https://www.heygen.com",
        docsUrl: "https://developers.heygen.com/docs",
        categories: ["video-generation", "speech", "decision-models"],
        notes: [
            "An error from HeyGen is returned as provider data and is " +
            "not charged.",
        ],
    },
    auth: { inject: presets.auth.header("X-Api-Key") },
    request: { baseUrl: "https://api.heygen.com" },
    timeouts: { requestMs: 60_000, runMs: 120_000 },
    usage: {
        /** THE credit system: HeyGen bills the account in US dollars. */
        credits: { default: { label: "US dollars" } },
    },
    output: {
        /**
         * HeyGen wraps a single result as `{data: {...}}`; callers get the
         * result. Runs AFTER usage.evidence, which reads the raw envelope.
         * The voice list is the one envelope that stays whole: its `data`
         * is an array and `has_more` / `next_token` sit beside it. A body
         * with no `data` object (the local voices/delete acknowledgement)
         * passes through.
         */
        fromResponse: ({ data, utils }) => {
            const inner = utils.json.optionalGet(data.output, "$.data");
            return inner !== undefined && inner !== null &&
                    typeof inner === "object" && !Array.isArray(inner)
                ? inner
                : data.output;
        },
    },
});
