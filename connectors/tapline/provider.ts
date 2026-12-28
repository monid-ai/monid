import { defineProvider, presets } from "@shared/core";

/**
 * Tapline (tapline.sh) — public platform data as structured JSON, every
 * endpoint a synchronous call on `https://api.tapline.sh` with ONE
 * `X-API-Key`.
 *
 * Rate card: each endpoint's `x-tapline-credit-cost` in
 * https://api.tapline.sh/openapi.json (verified 2026-12-28), pinned per
 * endpoint in Tapline credits. A `not_found` costs 0, except on YouTube
 * subtitles, and every non-2xx settles at zero here. Where the card says an
 * empty result is free, the endpoint bills only a non-empty result array
 * (the search1api posture).
 * No `consolidate`: the derived fold is the bill.
 *
 * Vendor non-2xx is DATA: errors arrive as `{code, message, request_id}`,
 * which `output.fromError` normalizes.
 */
export default defineProvider({
    name: "tapline",
    meta: {
        displayName: "Tapline",
        summary:
            "Public data from 10 platforms as JSON, in one synchronous call.",
        description:
            "Public data as structured JSON, returned in the same call: " +
            "Facebook, Instagram, TikTok, X, LinkedIn, YouTube, Pinterest, " +
            "Indeed, Zillow and Shopify. List endpoints page with a cursor. " +
            "Read-only: no posting, no private accounts.",
        homepageUrl: "https://tapline.sh",
        docsUrl: "https://tapline.sh/docs",
        categories: [
            "facebook",
            "instagram",
            "tiktok",
            "twitter",
            "linkedin",
            "youtube",
            "pinterest",
            "jobs",
            "real-estate",
            "shopify",
        ],
        notes: [
            "List endpoints return a cursor; pass it back unchanged for the " +
            "next page.",

            "Every non-2xx (401 bad key, 402 out of credits, 404 not " +
            "found, 422 invalid input, 429 rate limit) settles as a " +
            "provider error with zero usage.",
        ],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    request: {
        baseUrl: "https://api.tapline.sh",
        /** Tapline counts traffic per integration by User-Agent. */
        headers: { "User-Agent": "tapline-monid-connector" },
    },
    /** Live calls answer in 0.5 to 8 s; the rest is headroom. */
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: {
        /** THE credit system (design D26): Tapline meters in its own
         *  credits, one pool ⇒ id `default`. */
        credits: { default: { label: "Tapline credits" } },
    },
    output: {
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(data.output, "$.message");
            const code = utils.json.optionalGet(data.output, "$.code");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "Tapline API error",
                ...(typeof code === "string" ? { error_code: code } : {}),
                raw: data.output,
            };
        },
    },
});
