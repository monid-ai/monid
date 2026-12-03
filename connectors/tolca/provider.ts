import { defineProvider, presets } from "@shared/core";

/**
 * Tolca (https://tolca.tonbot.ca) — verification checks for agents that pay,
 * onboard or contract a counterparty: sanctions screening of a company name,
 * KYB company verification, company profiles read from the company's own
 * website, and a pre-payment check of an x402 payment request.
 *
 * Every endpoint is ONE synchronous JSON-over-HTTP POST against
 * `https://tolca.tonbot.ca/partner/v1/<service>`, the partner twin of the
 * public x402 route `/v1/<service>` (same input, same output). Agents pay the
 * public route per call over x402; a reseller calls the partner route with a
 * partner key in the `x-tolca-partner-key` header (401 when the key is
 * invalid or expired, 429 past its daily quota). The endpoint ids keep the
 * public `/v1/<service>` path (design D22): `/partner` is transport plumbing.
 *
 * Billing: each endpoint is a flat price per successful call, in US dollars,
 * pinned to Tolca's published list price (the `x-payment-info` block of
 * https://tolca.tonbot.ca/openapi.json). Tolca reports no meter in the
 * response body, so there is no `consolidate`: the derived fold settles.
 * A non-2xx answer (e.g. company-enrich's 404 when no website is found,
 * which Tolca itself never charges) is zero-billed by the engine.
 */
export default defineProvider({
    name: "tolca",
    meta: {
        displayName: "Tolca",
        summary: "Sanctions, KYB and pre-payment checks for agents.",
        description: "Verification checks for agents that pay, onboard or " +
            "contract a counterparty: sanctions screening of a company name " +
            "(US Consolidated Screening List incl. OFAC SDN, UK, EU and " +
            "Canadian lists, refreshed daily), KYB company verification " +
            "(sanctions, UK Companies House, Canada federal registry, GLEIF " +
            "and contractor licences), company profiles read live from the " +
            "company's own website, and a check of an x402 payment request " +
            "before paying it (payTo wallet vs sanctions, official USDC, " +
            "price and wallet vs the seller's public listing). Verdicts are " +
            "allow / review / block with reasons and dated sources; the " +
            "checks return an Ed25519-signed receipt.",
        homepageUrl: "https://tolca.tonbot.ca",
        docsUrl: "https://tolca.tonbot.ca/openapi.json",
        categories: ["compliance-screening"],
    },
    auth: { inject: presets.auth.header("x-tolca-partner-key") },
    request: { baseUrl: "https://tolca.tonbot.ca" },
    // company-enrich reads the company's website live and payment-check may
    // fetch the seller's 402: give them room beyond the 30 s default.
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: {
        /** THE credit system (design D26): Tolca's list prices are dollars
         *  per call, so the pool IS US dollars — pinned per endpoint. */
        credits: { default: { label: "US dollars" } },
    },
});
