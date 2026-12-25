import { z } from "zod";

/** Ichimoku Signal GET /signal/{pair} (openapi.json, 2026-12-16). */
export const zIchimokuSignalPathParams = z.object({
    pair: z.string().regex(/^[A-Za-z0-9]{2,12}(-[A-Za-z0-9]{2,12})?$/)
        .describe(
            "Crypto pair, e.g. BTC-USDT, ETH-USDT, TAO-USDT or BTCUSDT. " +
                "Looked up on Binance.US, then Kraken, Gate and MEXC.",
        ),
});

const INTERVALS = [
    "1m",
    "3m",
    "5m",
    "15m",
    "30m",
    "1h",
    "2h",
    "4h",
    "6h",
    "8h",
    "12h",
    "1d",
    "3d",
    "1w",
    "1M",
] as const;

export const zIchimokuSignalQueryParams = z.object({
    interval: z.enum(INTERVALS).optional().describe(
        "Candle interval; default 1h. Example: 4h.",
    ),
});
