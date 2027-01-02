import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCryptoNewsBody } from "./schema/inputs.ts";

/**
 * POST /api/v1/proxy/crypto-news (flat $0.0025 per successful call).
 *
 * Usage overrides the provider's placeholder PER_CALL with this service's
 * published price (https://agentsvc.io/api/v1/services/crypto-news, `price_usdc`).
 * Estimate and evidence are compiler-synthesized (flat model).
 */
export default defineEndpoint({
    meta: {
        displayName: "agentsvc Crypto News",
        summary: "Recent crypto news from five outlets, merged and ranked.",
        description:
            "Latest crypto news from CoinDesk, Cointelegraph, Decrypt, The Block " +
            "and Bitcoin Magazine, merged and ranked: a story covered by several " +
            "outlets is grouped and ranked higher, and newer stories rank higher. " +
            "Each article has title, source, URL, publish time, a 300-character " +
            "summary, mentioned tickers and the outlets that covered it. Filter by " +
            "coins (tickers), query keywords or sources; hours sets the lookback " +
            "(1 to 168, default 48) and limit the count (1 to 50, default 20). All " +
            "inputs are optional. Summaries only: pass article URLs to " +
            "agentsvc#web-scrape for full text. For general news use " +
            "agentsvc#news-search.",
        docsUrl: "https://agentsvc.io/services/crypto-news.md",
        categories: ["news-search"],
        notes: ["$0.0025 per call. A failed call is not charged."],
    },
    endpoint: "/crypto-news",
    request: { method: "POST", path: "/api/v1/proxy/crypto-news" },
    input: { schema: { body: zCryptoNewsBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.0025 },
        },
    },
});
