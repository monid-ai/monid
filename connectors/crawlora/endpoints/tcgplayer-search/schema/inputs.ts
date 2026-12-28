import { z } from "zod";

/** GET /tcgplayer/search query params: the vendor mirror
 *  (https://api.crawlora.net/swagger/doc.json, 2026-12-28). */
export const zTcgplayerSearchQueryParams = z.object({
    q: z.string().max(100).describe(
        "Required unless product_line is set. Example: charizard",
    ).optional(),
    product_line: z.string().describe(
        "url_value from facets.product_lines. Example: pokemon",
    ).optional(),
    set: z.string().describe(
        "url_value from facets.sets; needs product_line. Example: base-set",
    ).optional(),
    product_type: z.string().describe(
        "Value from facets.product_types. Example: Cards",
    ).optional(),
    rarity: z.string().describe("Exact rarity label. Example: Holo Rare")
        .optional(),
    min_price: z.number().describe("Lowest market price, USD.").optional(),
    max_price: z.number().describe("Highest market price, USD.").optional(),
    sort: z.enum([
        "market-price",
        "lowest-price",
        "lowest-price-with-shipping",
        "median-price",
        "listings",
        "sales",
        "product-name",
    ]).describe("Default relevance.").optional(),
    order: z.enum(["asc", "desc"]).describe(
        "Needs sort; default desc, asc for product-name.",
    ).optional(),
    limit: z.number().int().min(1).max(50).describe("Default 24.").optional(),
    offset: z.number().int().min(0).describe(
        "Offset plus limit is at most 9999.",
    ).optional(),
}).strict();
