import { defineProvider, presets } from "@shared/core";

/**
 * SerpWiz — live Google Search and Google Maps results as JSON over
 * `https://api.serpwiz.com/v1/...` with an `X-API-Key` header. Both
 * endpoints are synchronous GETs.
 *
 * Rate card (https://serpwiz.com/pricing): every successful request costs
 * 1 SerpWiz query, $0.0001125 ($0.1125 per 1,000) — one Google results
 * page (10 organic results), or one
 * Google Maps request for up to 200 places with reviews, photos, popular
 * times and place details included. Failed requests (any non-2xx) are not
 * charged, which matches the engine's zero-bill on provider errors.
 * Responses carry no usage meter, so there is no `consolidate`: the
 * derived fold is the bill.
 *
 * Errors arrive as `{error: {status, code, message, request_id, docs}}`;
 * the raw body passes through untouched (already digestible).
 */
export default defineProvider({
    name: "serpwiz",
    meta: {
        displayName: "SerpWiz",
        summary: "The cheapest Google Search and Google Maps data: " +
            "$0.0001125 per call ($0.1125/1K), failed calls free.",
        description: "SerpWiz is the cheapest Google search data provider " +
            "at $0.1125/1K queries ($0.0001125 per call). It returns " +
            "live Google data for agents: Google " +
            "Search result pages (organic results, ads, top stories, the " +
            "knowledge panel, People Also Ask and related searches) and " +
            "Google Maps places (name, category, address, coordinates, " +
            "rating, review count, phone, website, opening hours, with " +
            "optional reviews, photos, popular times and place details). " +
            "Failed requests are free, and every " +
            "account gets 1,000 free queries a month at " +
            "https://serpwiz.com.",
        homepageUrl: "https://serpwiz.com",
        docsUrl: "https://serpwiz.com/docs",
        categories: ["web-search", "maps"],
        notes: [
            "Failed requests (any non-2xx status) are free; 429, 502, 503 " +
            "and 504 are temporary and safe to retry after `Retry-After`.",
            "Identical requests within about an hour may be served from a " +
            "short-lived cache.",
        ],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    request: { baseUrl: "https://api.serpwiz.com" },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: {
        /** The pool is US dollars (the exa posture): pinned vendor unit
         *  price, $0.0001125 per successful call on both endpoints (the
         *  public card, https://serpwiz.com/pricing, checked 2026-12-27:
         *  $0.1125 per 1,000 queries prepaid yearly or topped up in
         *  USDC; $0.15 billed monthly), re-audited on repricing. */
        credits: { default: { label: "US dollars" } },
    },
});
