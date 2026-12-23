import { z } from "zod";

export const zZaptollCryptoQuoteQueryParams = z.object({
    symbols: z.string().min(1).max(120).optional().describe(
        "Comma-separated crypto symbols, 1 to 10. Defaults to BTC,ETH,SOL. Example: BTC,ETH.",
    ),
});
