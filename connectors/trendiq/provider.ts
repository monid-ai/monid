import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * Trend IQ (trendiq.net) — AI chart analysis that turns a market's recent
 * candles into one trade plan: a signal, an entry, a stop and a target,
 * with the reasons. Authenticated REST against `https://trendiq.net`,
 * `Authorization: Bearer <partner secret>`.
 *
 * Catalog surface: `POST /api/v1/partner/analyze`, the server-to-server
 * analysis Trend IQ runs for partners (no Trend IQ user account, no
 * per-user credits). Markets are named the way Hyperliquid names them
 * (`BTC`, `kPEPE`, `xyz:NVDA`, `xyz:GOLD`) and their candles are read
 * from Hyperliquid, so the plan's prices are that venue's own.
 *
 * Billing: Trend IQ invoices Monid monthly for the calls that returned a
 * plan (HTTP 200), so the Monid-facing pool is US dollars at a flat $0.50
 * per call. Every non-2xx (bad market, no usable plan, busy, timeout) is
 * zero-billed by the engine, matching Trend IQ's own meter.
 */
export default defineProvider({
    name: "trendiq",
    meta: {
        displayName: "Trend IQ",
        summary:
            "AI chart analysis: a trade plan (signal, entry, stop, target, reasons) for a crypto or US-stock market.",
        description: "Trend IQ reads a market's last 300 candles on the " +
            "timeframe you pick (15m, 1h, 4h or 1d) and returns one " +
            "technical-analysis trade plan: a signal (buy now, buy on a " +
            "pullback, buy a breakout, or the three sell twins), the " +
            "entry, stop-loss and take-profit prices, the reward-to-risk " +
            "ratio, a short summary and the reasons, plus the support " +
            "and resistance levels it rests on. Markets are Hyperliquid's: " +
            "crypto perps (BTC, ETH, SOL, kPEPE...) and the xyz builder " +
            "dex's US stocks, commodities, FX and indices (xyz:NVDA, " +
            "xyz:TSLA, xyz:GOLD, xyz:SP500...). Answers in English, " +
            "Chinese, Japanese, Korean, Portuguese or Spanish. One " +
            "market per call; a run takes 5-60 seconds. $0.50 per plan; " +
            "a market that cannot be analysed or a chart with no clear " +
            "setup is free. Will not: place orders, give a plan for " +
            "markets Hyperliquid does not list, or read fundamentals or " +
            "news.",
        homepageUrl: "https://trendiq.net",
        categories: ["crypto-signals", "equities"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://trendiq.net" },
    // The analysis stays under 88 s on Trend IQ's side (504 past it).
    timeouts: { requestMs: 95_000, runMs: 95_000 },
    usage: {
        /** THE credit system (design D26): Trend IQ prices Monid in
         *  dollars, so the pool is USD, the exa / keenable posture. */
        credits: { default: { label: "US dollars" } },
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "trade plan",
            consumes: { credit: "default", amount: 0.5 },
        },
    },
});
