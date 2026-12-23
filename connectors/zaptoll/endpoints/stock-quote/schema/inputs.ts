import { z } from "zod";

export const zZaptollStockQuoteQueryParams = z.object({
    tickers: z.string().min(1).max(60).describe(
        "Comma-separated US stock tickers, 1 to 5. Example: AAPL,MSFT.",
    ),
});
