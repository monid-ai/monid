import { z } from "zod";

/**
 * POST /api/v1/proxy/crypto-news body, from the published input schema
 * (https://agentsvc.io/api/v1/services/crypto-news). Every field is
 * optional; vendor defaults (hours 48, limit 20) are described, not
 * applied.
 */
export const zCryptoNewsBody = z.strictObject({
    coins: z.array(z.string().min(1)).optional().describe(
        'Tickers to filter by, for example ["BTC", "ETH"].',
    ),
    query: z.array(z.string().min(1)).optional().describe(
        "Keywords to filter by.",
    ),
    hours: z.number().int().min(1).max(168).optional().describe(
        "Lookback window in hours, 1 to 168. Vendor default 48.",
    ),
    limit: z.number().int().min(1).max(50).optional().describe(
        "Number of articles to return, 1 to 50. Vendor default 20.",
    ),
    sources: z.array(
        z.enum([
            "CoinDesk",
            "Cointelegraph",
            "Decrypt",
            "The Block",
            "Bitcoin Magazine",
        ]),
    ).optional().describe("Only these outlets."),
});
