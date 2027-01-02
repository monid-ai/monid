import { z } from "zod";

/** GET /tradingview/symbol/technicals query params: the vendor mirror
 *  (https://api.crawlora.net/swagger/doc.json, 2026-12-28). */
export const zTradingviewSymbolTechnicalsQueryParams = z.object({
    symbol: z.string().min(1).describe(
        "EXCHANGE:SYMBOL, taken from ticker in the symbol search. Example: NASDAQ:AAPL",
    ),
    interval: z.enum([
        "1",
        "5",
        "15",
        "30",
        "60",
        "120",
        "240",
        "1D",
        "1W",
        "1M",
    ]).describe("Minutes, or 1D, 1W, 1M; default 1D.").optional(),
}).strict();
