import { defineProvider } from "@shared/core";
import { z } from "zod";

/**
 * TickerLayer (tickerlayer.com): market data for forex, commodities, stock
 * indices, stocks, ETFs, crypto and government bonds, plus market hours and
 * holidays. Twenty-six synchronous GETs on the pay-per-call gateway
 * `https://x402.tickerlayer.com`.
 *
 * PAYMENT: x402 v2, scheme `exact`, USDC on Base (`eip155:8453`). THERE IS NO
 * API KEY AND NO ACCOUNT. An unpaid GET answers HTTP 402 with the exact price
 * of that URL and the receiver in a base64 JSON `PAYMENT-REQUIRED` header; the
 * payer retries the same URL with `PAYMENT-SIGNATURE`. So the credential shape
 * is empty and `auth.inject` adds nothing: paying is the transport's job. A
 * transport that cannot pay gets the 402 back as data, at zero usage.
 *
 * Read the receiver from the challenge, do not pin it.
 *
 * SANDBOX: `https://x402-testnet.tickerlayer.com` serves the same paths and
 * prices for test USDC on Base Sepolia (`eip155:84532`).
 *
 * BILLING: the pool is US dollars (USDC, one to one). The gateway prepares and
 * checks the response first and settles after, so a bad parameter, an unknown
 * symbol, an empty answer or a failure of ours is never charged; the engine
 * zero-bills every non-2xx as well. No body carries a meter, so there is no
 * `consolidate`: the derived fold is the bill. SOURCE of every price: the live
 * https://x402.tickerlayer.com/catalog, read 2026-12-30.
 *
 * RECEIPTS: every paid response carries `x-tickerlayer-receipt`, a signed JWT
 * with the transaction, the amount, the resource and the SHA-256 of the body
 * (key at `/.well-known/jwks.json`).
 *
 * ERRORS: `{error, message}`. The request checks run before the challenge:
 * 400 `invalid_request`, 404 `not_found`. An unknown symbol is found out only
 * after the payment is authorized: `resource_not_settled`, not charged.
 */
export default defineProvider({
    name: "tickerlayer",
    meta: {
        displayName: "TickerLayer",
        summary:
            "Live quotes and historical bars for forex, commodities, stock " +
            "indices, stocks, ETFs and crypto, paid per call.",
        description: "Market data in one format across asset classes: " +
            "currency pairs, gold, silver, oil and other commodities, stock " +
            "indices, US and international stocks, ETFs and crypto. For " +
            "each class there is a current quote, a snapshot with the daily " +
            "change, and historical bars from 1 minute to 1 day; also " +
            "government bond yields, market status, trading sessions and " +
            "holidays. Quotes cost 0.01 US dollars, snapshots 0.02, and a " +
            "page of bars 0.03 to 0.10. It has no company fundamentals, " +
            "news, options or order books, and it does not place trades.",
        homepageUrl: "https://tickerlayer.com",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["forex", "commodities", "equities", "token-prices"],
        notes: [
            "Prices are indicative market data for information and " +
            "analysis, not for order execution.",
            "Outside trading hours a quote is the last one of the session: " +
            "read `timestamp`, or ask tickerlayer#v1/markets/status.",
            "Failed calls are not charged: bad parameters, unknown symbols " +
            "and unavailable data all settle at zero.",
        ],
    },
    auth: {
        /** No secret exists, so the shape is empty rather than the default
         *  `{apiKey}`: nothing is ever asked of the host. */
        credentials: z.object({}),
        inject: ({ data }) => data.request,
    },
    request: {
        baseUrl: "https://x402.tickerlayer.com",
        headers: { Accept: "application/json" },
    },
    timeouts: { requestMs: 30_000, runMs: 45_000 },
    usage: { credits: { default: { label: "US dollars" } } },
    output: {
        /** `{error, message}` becomes `{code, message, raw}`. A 402 is named
         *  for what it is: the call was not paid, the request was fine. */
        fromError: ({ data, utils }) => {
            const code = utils.json.optionalGet(data.output, "$.error");
            const message = utils.json.optionalGet(data.output, "$.message");
            return {
                code: typeof code === "string" ? code : "provider_error",
                message: code === "payment_required"
                    ? "This call is paid over x402 and no payment was " +
                        "attached. The request itself is valid."
                    : typeof message === "string"
                    ? message
                    : "TickerLayer could not answer this call.",
                raw: data.output,
            };
        },
    },
});
