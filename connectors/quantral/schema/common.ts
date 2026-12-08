import { z } from "zod";

/** A ticker in the URL path. Quantral normalizes case and exchange suffixes. */
export const zTickerPathParams = z.object({
    ticker: z.string().min(1).max(100).describe(
        "Ticker symbol, for example NVDA, 005930 (Samsung) or 2330 (TSMC). " +
            "Use Company Search when you only have a name.",
    ),
}).strict();
