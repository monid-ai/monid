import { defineProvider, presets } from "@shared/core";

/**
 * JSON2Video (json2video.com) — finished videos, not clips: a narrated
 * reel from an idea or a script, or a video rendered from a JSON
 * description of scenes and elements. One host, one `x-api-key` header.
 * Two endpoints, both asynchronous (start, then poll).
 *
 * BILLING: the account meters in JSON2Video credits, and a credit's dollar
 * price depends on the plan or credit pack that bought it, so the pool is
 * credits and the conversion stays the broker card's job (as Firecrawl).
 * Rates are JSON2Video's list rates (json2video.com/docs/v2/reference/
 * credits/credit-consumption, read 2026-12-23): a photo reel is 100
 * credits flat, a render 1 credit per second of output at any resolution.
 * Both endpoints read the vendor's own meter (design D27) from the
 * finished job, so the claim settles and the rates cross-check it.
 *
 * TENANCY: every Monid caller shares one JSON2Video account. Nothing that
 * reads or writes the account's own saved things is mirrored: templates,
 * saved delivery destinations, webhooks, the Brand profile, "save as
 * template", or the account's movie and reel lists. The job id a run
 * polls lives in the run state and is never a caller input.
 *
 * NO provider lifecycle: each endpoint authors its own start and poll.
 */
export default defineProvider({
    name: "json2video",
    meta: {
        displayName: "JSON2Video",
        summary: "Finished, edited videos: a narrated reel from an idea or " +
            "a script, or a video rendered from a JSON description.",
        description: "JSON2Video makes the whole video, not a clip. Reels: " +
            "one call with an idea or your script returns a finished " +
            "narrated short video (15-90 s, vertical, horizontal or " +
            "square) with the script written for you, pictures, " +
            "voice-over, music and subtitles, for a flat price. Render: " +
            "full control, a video rendered from a JSON description of " +
            "scenes and elements (text, images, video clips, audio, " +
            "voice-over, subtitles, HTML), billed per second of output. " +
            "Outputs are MP4 links to download. Use a video-generation " +
            "model (Kling, HeyGen, MiniMax) to make a single AI clip, and " +
            "put its URL in a Render scene to edit it into a video.",
        homepageUrl: "https://json2video.com",
        docsUrl: "https://json2video.com/docs/v2/",
        categories: ["video-generation"],
        notes: [
            "An error from JSON2Video is returned as provider data and is " +
            "not charged; a reel or render that fails after it starts is " +
            "not charged either.",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://api.json2video.com" },
    timeouts: { requestMs: 30_000, runMs: 120_000 },
    usage: {
        /** THE credit system: JSON2Video credits, whose dollar price is
         *  plan-dependent. */
        credits: { default: { label: "JSON2Video credits" } },
    },
    output: {
        /**
         * THE OPERATOR'S ACCOUNT STAYS PRIVATE. Every call runs on one
         * JSON2Video key, so a balance, plan or key fact in an error is
         * about the operator, not the caller (an agent would tell its user
         * to top up the wrong account). The account refusals become a
         * neutral `provider_unavailable`; the account-wide caps on reels
         * read as busy capacity; `balance` is dropped from what is passed
         * on. A refusal arrives as a `code` slug (`/v2/reels`, and
         * `error.code` on a failed reel) or as a plain `message`
         * (`/v2/movies`). Everything else passes through.
         */
        fromError: ({ data, utils }) => {
            const code = utils.json.optionalGet(data.output, "$.code") ??
                utils.json.optionalGet(data.output, "$.error.code");
            const message = utils.json.optionalGet(data.output, "$.message");
            const lower = typeof message === "string"
                ? message.toLowerCase()
                : "";
            const refusesAccount = code === "insufficient_credits" ||
                code === "account_suspended" || code === "paid_only" ||
                code === "unauthorized" ||
                [
                    "enough credits",
                    "out of credits",
                    "api key",
                    "suspended",
                    // /v2/movies plan refusals: "You exceeded the quota of
                    // movies in your plan", "Movie is larger (…) than your
                    // plan allowance (…)"
                    "quota of",
                    "plan allowance",
                    "your plan",
                ].some((phrase) => lower.includes(phrase));
            if (refusesAccount) {
                return {
                    error: "provider_unavailable",
                    message: "The video provider is temporarily " +
                        "unavailable. Try again later.",
                    retryable: true,
                };
            }
            if (
                code === "too_many_reels" || code === "daily_limit" ||
                code === "reels_paused" || code === "busy"
            ) {
                return {
                    error: "capacity_busy",
                    message: "Video capacity is busy right now. Try again " +
                        "in a few minutes.",
                    retryable: true,
                };
            }
            if (
                data.output !== null && typeof data.output === "object" &&
                !Array.isArray(data.output) && "balance" in data.output
            ) {
                return utils.json.pluck(data.output, "$.balance").rest;
            }
            return data.output;
        },
    },
});
