import { z } from "zod";

/** `POST /api/v1/partner/analyze` body, as Trend IQ accepts it. Trend IQ
 *  reads an unknown `userLanguage` as English and rejects everything else
 *  it cannot serve with a 4xx. */
export const zTrendiqAnalyzeBody = z.object({
    /** Hyperliquid's market name: a coin (`BTC`, `kPEPE`) or a builder
     *  dex market (`xyz:NVDA`). */
    symbol: z.string(),
    /** The candle timeframe the plan is read from. */
    timeRange: z.enum(["15m", "1h", "4h", "1d"]),
    /** `swing` (default) or `scalp`. */
    tradeType: z.enum(["swing", "scalp"]).optional(),
    /** The language of `summary` and `reasons` (default `en`). */
    userLanguage: z.enum(["en", "zh", "ja", "ko", "pt", "es"]).optional(),
    /** Where the candles come from; Hyperliquid is the only venue. */
    venue: z.enum(["hyperliquid"]).optional(),
});
