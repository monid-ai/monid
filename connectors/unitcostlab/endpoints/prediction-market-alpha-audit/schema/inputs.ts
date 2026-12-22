import { z } from "zod";

export const zBody = z.strictObject({
    "market_slug": z.string().min(3).max(240).describe(
        'Optional Polymarket market slug (e.g. "fed-rate-cut-in-march-2026") for exact market & resolution rule lookup.',
    ).optional(),
    "polymarket_condition_id": z.string().min(6).max(120).describe(
        "Optional Polymarket condition_id for exact Polymarket-Kalshi pair and smart-wallet positioning lookup.",
    ).optional(),
    "kalshi_market_ticker": z.string().min(2).max(120).describe(
        "Optional Kalshi market ticker for cross-venue spread matching.",
    ).optional(),
    "category": z.enum([
        "crypto",
        "culture",
        "economics",
        "financials",
        "politics",
        "stem",
        "sports",
    ]).describe(
        "Optional prediction market category to scan highest-spread active cross-venue pairs.",
    ).optional(),
    "query": z.string().min(2).max(120).describe(
        "Optional event keyword for live X (Twitter) ground-truth chatter and UMA dispute matching.",
    ).optional(),
});
