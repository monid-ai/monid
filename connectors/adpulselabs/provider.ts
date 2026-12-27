import { defineProvider, presets } from "@shared/core";

/**
 * AdPulse Labs — nine synchronous browserless Go REST APIs hosted on
 * `https://api.openagentgateway.shop` behind an `X-Monid-Secret` header:
 * Workday, Greenhouse, Ashby, Lever and 13-ATS RoleSignal hiring data, Google
 * Ads Transparency creatives, StackScope tech/pixel/DNS scans, SiteBrief
 * website enrichment, and FilingSignal SEC EDGAR ticker dossiers.
 *
 * Rate card: flat PER_CALL US-dollar pricing — $0.0005 per successful call
 * for Greenhouse jobs, Ashby jobs, Lever jobs, StackScope scans and SEC
 * ticker dossiers; $0.001 per successful call for Workday jobs, RoleSignal
 * jobs, Google Ads Transparency searches and SiteBrief website enrichment.
 * Non-2xx responses are not charged, which matches the engine's zero-bill on
 * provider errors. Responses carry no usage meter on Monid traffic, so there
 * is no `consolidate`: the derived fold is the bill.
 *
 * Errors arrive as concise JSON (`{"error": "..."}`), so the raw body passes
 * through untouched without `fromError`.
 */
export default defineProvider({
    name: "adpulselabs",
    meta: {
        displayName: "AdPulse Labs",
        summary: "Browserless Go APIs for Workday, Greenhouse, Ashby, Lever " +
            "and 13-ATS jobs, Google Ads Transparency, tech stacks, website " +
            "enrichment and SEC EDGAR dossiers ($0.0005-$0.001/call).",
        description: "AdPulse Labs provides nine browserless Go REST APIs " +
            "for live B2B intelligence, hiring data, ad transparency, tech " +
            "stack detection, website enrichment and official SEC EDGAR " +
            "filings. Covers 380K+ Workday jobs (2,687 portals), 191K+ " +
            "Greenhouse jobs (5,642 boards), 66.9K+ Ashby startup jobs " +
            "(3,771 boards), 61.7K+ Lever US and EU jobs (1,663 boards), " +
            "13-ATS hiring detection, Google Ads Transparency search, 226 " +
            "web technologies with static GTM ad pixel unpacking and 69 " +
            "DNS-verified SaaS signals, public business website enrichment " +
            "(/pricing and /llms.txt), and single-call SEC EDGAR ticker " +
            "dossiers. Priced at $0.0005 to $0.001 per successful call with " +
            "failed requests free.",
        homepageUrl: "https://github.com/yun87457-web/adpulse-mcp-servers",
        docsUrl: "https://github.com/yun87457-web/adpulse-mcp-servers",
        categories: ["jobs", "company-enrichment"],
        notes: [
            "Failed requests (any non-2xx status) are free; HTTP 424 " +
            "(upstream unreachable) and 429 (rate limited) are transient " +
            "and safe to retry after `Retry-After`.",
            "Independent data APIs, not affiliated with Google, Workday, " +
            "Greenhouse, Ashby, Lever, or the U.S. SEC.",
        ],
    },
    auth: { inject: presets.auth.header("X-Monid-Secret") },
    request: { baseUrl: "https://api.openagentgateway.shop" },
    timeouts: { requestMs: 45_000, runMs: 45_000 },
    usage: {
        /** The pool is US dollars (the exa posture): pinned flat per-call
         *  vendor unit prices ($0.0005 or $0.001 depending on endpoint). */
        credits: { default: { label: "US dollars" } },
    },
});
