import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zZaptollCryptoQuoteQueryParams } from "./schema/inputs.ts";

/**
 * GET /v1/crypto/quote — $0.003 per successful call.
 *
 * Flat per-call price. The settled amount comes from ZapToll's own
 * credits_charged receipt (provider consolidate), so a free try or an
 * uncharged call settles at what ZapToll actually charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "ZapToll Crypto Quote",
        summary: "Live crypto quotes from Coinbase for up to 10 coins.",
        description:
            "Live crypto quotes from Coinbase Exchange: price, bid, ask, 24h change, 24h high and low, and volume, for 1 to 10 coins. Defaults to BTC, ETH and SOL when no symbols are given. For a pre-trade risk grade of a token or wallet use zaptoll#token-verdict.",
        docsUrl: "https://zaptoll.com/docs",
        categories: ["token-prices"],
    },
    endpoint: "/crypto-quote",
    request: { method: "GET", path: "/v1/crypto/quote" },
    input: { schema: { queryParams: zZaptollCryptoQuoteQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.003 },
        },
    },
});
