import { z } from "zod";

export const zBody = z.strictObject({
    "item_query": z.string().min(3).max(160).describe(
        'Exact collectible, trading card, sneaker, watch, or vintage SKU query (e.g. "1999 Pokemon Base Set Charizard Holo").',
    ),
    "grade": z.string().max(40).describe(
        'Optional grading requirement to filter comps strictly (e.g. "PSA 9", "BGS 9.5", "CGC 9.8", "raw").',
    ).optional(),
    "exclude_terms": z.array(z.string().min(2).max(40)).max(8).describe(
        'Optional additional keywords to reject from comparable sales (e.g. ["japanese", "shadowless", "celebrations"]).',
    ).optional(),
    "asking_price_usd": z.number().gt(0).max(500000).describe(
        "Optional seller asking price in USD to evaluate against max safe buy and compute counter-offer delta.",
    ).optional(),
    "platform_fee_pct": z.number().min(0).max(40).optional().describe(
        "Resale marketplace final-value fee percentage (default: 13.25 for eBay standard collectibles).",
    ),
    "shipping_usd": z.number().min(0).max(500).optional().describe(
        "Estimated insured outbound shipping + grading/packaging cost per unit in USD (default: 12).",
    ),
    "return_loss_pct": z.number().min(0).max(25).optional().describe(
        "Expected return/chargeback/damage reserve percentage (default: 2).",
    ),
    "safety_margin_pct": z.number().min(0).max(60).optional().describe(
        "Required net profit safety margin percentage below expected net resale proceeds (default: 15).",
    ),
}).describe(
    "Price a collectible from live verified eBay accepted offers & active listings, strip noise/wrong grades, and compute max safe bid.",
);
