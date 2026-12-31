import { defineProvider, presets } from "@shared/core";

/**
 * Exit Market (The Garrison, Seoul): who buys whom, and why, from ten years of
 * acquisition filings in Korea (DART), the United States (SEC EDGAR) and Japan
 * (EDINET). Every deal is read from the filing itself and cross-checked
 * against its source text; deal values are the filed figure, a merger-proxy
 * figure, or a figure computed from per-share terms, and each says which.
 *
 * Every endpoint is one synchronous JSON call against
 * `https://meepktcsivpiwhrojnkk.supabase.co/functions/v1/api/v1` with
 * `Authorization: Bearer em_live_...`. Exit Market bills in US dollars from
 * a prepaid balance and reports its own charge on every response as
 * `charged_usd`, so the provider owns the settle: `credits` declares the
 * pool, `consolidate` lifts `charged_usd` out of the payload as the claim.
 * A repeat of the same paid lookup on the same UTC day is not charged again
 * by Exit Market and reports 0, which claims nothing and lets the pinned
 * card settle.
 */
export default defineProvider({
    name: "exitmarket",
    meta: {
        displayName: "Exit Market",
        summary: "M&A from Korean, US and Japanese filings: who buys " +
            "whom, likely acquirers, and exit plans.",
        description: "Acquisition data for agents, built from ten years of " +
            "filings in Korea (DART), the United States (SEC EDGAR) and " +
            "Japan (EDINET), with every deal checked against its source " +
            "filing. See which sectors are being bought this month in each " +
            "country, the latest disclosed acquisitions with deal values in " +
            "USD, every acquisition a company has disclosed, and a ranked " +
            "list of likely acquirers for a company in a GICS sub-industry: " +
            "repeat buyers of the same industry, value-chain neighbours, and " +
            "foreign buyers entering the market. Can also build a full Exit " +
            "Plan report for a company.",
        homepageUrl: "https://exit-market.dongokahn7.workers.dev",
        docsUrl: "https://exit-market.dongokahn7.workers.dev/docs/api",
        categories: ["funding-data"],
        notes: [
            "Coverage: Korea, the United States and Japan, filings since 2016.",
            "Errors are free; a repeat of the same paid lookup on the same " +
            "day is not charged again by Exit Market.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: {
        baseUrl: "https://meepktcsivpiwhrojnkk.supabase.co/functions/v1/api/v1",
    },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.charged_usd",
            );
            return {
                credits: {
                    ...(typeof value === "number" && value > 0
                        ? { default: value }
                        : {}),
                },
                output: rest,
            };
        },
    },
});
