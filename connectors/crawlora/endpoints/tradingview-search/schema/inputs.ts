import { z } from "zod";

/** GET /tradingview/search query params: the vendor mirror
 *  (https://api.crawlora.net/swagger/doc.json, 2026-12-28). */
export const zTradingviewSearchQueryParams = z.object({
    q: z.string().max(100).describe(
        "Ticker, name, ISIN or CUSIP; required unless type is economic. Example: apple",
    ).optional(),
    type: z.enum([
        "stocks",
        "funds",
        "futures",
        "forex",
        "cfd",
        "crypto",
        "index",
        "bond",
        "economic",
        "options",
    ]).describe("Default every class.").optional(),
    exchange: z.string().describe(
        "Exchange code to search within. Example: NASDAQ",
    ).optional(),
    country: z.string().describe(
        "Two-letter code; with type stocks, funds, bond, economic or index. Example: US",
    ).optional(),
    lang: z.enum([
        "ar",
        "de",
        "en",
        "en_IN",
        "es",
        "fr",
        "he",
        "id",
        "it",
        "ja",
        "ko",
        "ms",
        "pl",
        "pt",
        "ru",
        "th",
        "tr",
        "vi",
        "zh-Hans",
        "zh-Hant",
    ]).describe("Language of the returned text, default en.").optional(),
    offset: z.number().int().min(0).max(10000).describe("Results to skip.")
        .optional(),
}).strict();
