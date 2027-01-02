import { defineProvider, presets } from "@shared/core";

/**
 * Groundsocial (groundsocial.dev): public social data as JSON. Sixteen
 * synchronous GETs on ONE host (`https://api.groundsocial.dev/v1/...`) with
 * ONE Bearer key, so both the auth and the error hook live here and every
 * endpoint inherits them.
 *
 * BILLING: every endpoint has a fixed credit price, published per endpoint
 * at `GET https://api.groundsocial.dev/v1/platforms` and in the OpenAPI
 * `x-credits` field (read 2026-12-04). Credits are sold in prepaid packs at
 * $1.00 per 1,000 (https://groundsocial.dev/pricing). A call is charged only
 * when it succeeds: every non-2xx (400 invalid input, 401, 402 out of
 * credits or spend cap, 404, 503 upstream_unavailable) costs nothing. Each
 * response carries `x-credits-charged`; no body carries a meter, so there is
 * no `consolidate` and each endpoint pins its flat PER_CALL price.
 */
export default defineProvider({
    name: "groundsocial",
    meta: {
        displayName: "Groundsocial",
        summary: "Public social data as JSON: Reddit, X, TikTok, Instagram, " +
            "YouTube, LinkedIn and Meta Ad Library.",
        description: "Public, logged-out social data read live at request " +
            "time: Reddit posts, comment trees and search; X (Twitter) " +
            "posts, timelines and search; TikTok search, profiles and " +
            "transcripts; Instagram profiles and comments; YouTube search " +
            "and transcripts; LinkedIn profiles and company pages; and the " +
            "Meta Ad Library. Responses keep each platform's own JSON shape " +
            "(Reddit Things and Listings, X API v2 objects), so existing " +
            "parsers keep working. Failed calls are never charged.",
        homepageUrl: "https://groundsocial.dev",
        docsUrl: "https://groundsocial.dev/docs",
        categories: [
            "reddit",
            "twitter",
            "tiktok",
            "instagram",
            "youtube",
            "linkedin",
            "facebook",
        ],
        /** Provider-wide caveats (concatenated before each endpoint's). */
        notes: [
            "Each endpoint costs a fixed number of Groundsocial credits per " +
            "successful call (1-10 here; $1.00 per 1,000 credits at list " +
            "price). Every non-2xx answer is free.",

            "No per-key request or concurrency limit. When a platform slows " +
            "Groundsocial down, the call answers 503 upstream_unavailable " +
            "with Retry-After and is not charged; retry with backoff.",

            "Errors are `{ error: { code, message, hint, retryable, " +
            "request_id } }`; `hint` says what to do next.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    // The version segment lives in the base URL, so ids read
    // `groundsocial#reddit/search/posts`.
    request: { baseUrl: "https://api.groundsocial.dev/v1" },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    output: {
        /** Groundsocial's error body → `{ message, code, retryable, raw }`.
         *  Runs only on provider-error envelopes, after the engine forced
         *  zero usage; the raw body rides under `raw`. */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const code = utils.json.optionalGet(data.output, "$.error.code");
            const retryable = utils.json.optionalGet(
                data.output,
                "$.error.retryable",
            );
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "Groundsocial API error",
                ...(typeof code === "string" ? { code } : {}),
                ...(typeof retryable === "boolean" ? { retryable } : {}),
                raw: data.output,
            };
        },
    },
    usage: {
        credits: { default: { label: "Groundsocial credits" } },
    },
});
