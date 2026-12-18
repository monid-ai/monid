import { defineEndpoint } from "@shared/core";
import {
    zIchimokuSignalPathParams,
    zIchimokuSignalQueryParams,
} from "./schema/inputs.ts";

/**
 * Ichimoku Signal — `GET https://ichimoku-signal.fizzl.eu/signal/{pair}`.
 *
 * $0.01 per signal: falls back to the provider's PER_CALL model. The
 * native path carries a `{pair}` placeholder, so the public identity is
 * pinned to `/ichimoku/signal`.
 */
export default defineEndpoint({
    meta: {
        displayName: "Ichimoku Cloud Signal",
        summary:
            "Get the Ichimoku Cloud signal for a crypto pair: bullish, bearish or neutral, with the cloud lines.",
        description: "The Ichimoku Cloud reading for one crypto pair on " +
            "one interval (default 1h): signal (bullish, bearish or " +
            "neutral), price, Tenkan-sen, Kijun-sen, Senkou spans A and B " +
            "(current and future cloud), the price's position against the " +
            "cloud, the Tenkan/Kijun cross, market context and recent " +
            "news. Candles from Binance.US, Kraken, Gate or MEXC. A " +
            "market signal, not advice.",
        docsUrl: "https://ichimoku-signal.fizzl.eu/openapi.json",
        categories: ["crypto-signals"],
        notes: [
            "$0.01 per signal. An unknown pair answers 404 before any " +
            "charge.",
        ],
    },
    endpoint: "/ichimoku/signal",
    request: {
        method: "GET",
        path: "/signal/{pair}",
        baseUrl: "https://ichimoku-signal.fizzl.eu",
    },
    input: {
        schema: {
            pathParams: zIchimokuSignalPathParams,
            queryParams: zIchimokuSignalQueryParams,
        },
    },
});
