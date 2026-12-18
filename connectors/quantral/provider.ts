import { defineProvider, presets } from "@shared/core";

/**
 * Quantral (quantral.com): stock sentiment for agents. Every endpoint is a
 * synchronous GET against `https://app.quantral.com/api/v1/...` returning
 * plain JSON, with Bearer auth (an account API key, `qtl_live_...`).
 *
 * BILLING. Quantral publishes a flat US-dollar price per call
 * (https://app.quantral.com/api/v1/openapi.json, `x-price-usd` on each
 * operation; checked 2026-12-08): 0.01 for scores, top lists, signals and
 * stories, 0.005 for company facts and events, company search free. The
 * pool is US dollars and every billable endpoint is one PER_CALL line.
 * Responses carry no meter, so there is no consolidate: the fold is the bill.
 * Non-2xx (unknown ticker, bad parameter) settles at zero, matching
 * Quantral's own rule of charging only when a call returns data.
 */
export default defineProvider({
    name: "quantral",
    meta: {
        displayName: "Quantral",
        summary:
            "Stock sentiment: 0-100 signal scores from graded investors, insiders and politicians.",
        description: "Quantral tracks what investors, commentators, " +
            "insiders and politicians say and do about public companies " +
            "across X, Reddit, Substack, YouTube shows, Korean investor " +
            "blogs and SEC, STOCK Act and OpenDART filings, and turns it " +
            "into a 0-100 signal score per company for 24h and 7d " +
            "(tiers: Exceptional, Strong, Moderate, Weak, Negative). " +
            "Every author is graded on a verified track record and the " +
            "score weights them by it. Covers US, Korean and Taiwanese " +
            "listings. Sentiment data, not investment advice.",
        homepageUrl: "https://quantral.com",
        docsUrl: "https://app.quantral.com/docs/api",
        categories: ["equities"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://app.quantral.com/api/v1" },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: {
        /** Quantral prices in dollars, so the single pool is US dollars. */
        credits: { default: { label: "US dollars" } },
    },
});
