import { z } from "zod";

/** GET /tradingview/symbol query params: the vendor mirror
 *  (https://api.crawlora.net/swagger/doc.json, 2026-12-28). */
export const zTradingviewSymbolQueryParams = z.object({
    symbol: z.string().min(1).describe(
        "EXCHANGE:SYMBOL, taken from ticker in the symbol search. Example: NASDAQ:AAPL",
    ),
    fields: z.string().regex(/^[^,]*(?:,[^,]*){0,59}$/).describe(
        "Comma-separated field names, at most 60; the default set covers price, performance and fundamentals. Example: close,volume,market_cap_basic",
    ).optional(),
}).strict();
