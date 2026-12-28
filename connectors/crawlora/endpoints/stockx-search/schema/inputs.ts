import { z } from "zod";

/** Comma-separated lists. The vendor ignores case and spaces around commas. */
const BRANDS = /^ *[A-Za-z0-9-]+ *(?:, *[A-Za-z0-9-]+ *)*$/;
const GENDERS =
    /^ *(?:[Mm]en|[Ww]omen|[Kk]ids|[Uu]nisex|MEN|WOMEN|KIDS|UNISEX) *(?:, *(?:[Mm]en|[Ww]omen|[Kk]ids|[Uu]nisex|MEN|WOMEN|KIDS|UNISEX) *)*$/;

/** GET /stockx/search query params: the vendor mirror
 *  (https://api.crawlora.net/swagger/doc.json, 2026-12-28). */
export const zStockxSearchQueryParams = z.object({
    category: z.enum([
        "sneakers",
        "shoes",
        "apparel",
        "accessories",
        "collectibles",
        "trading-cards",
        "electronics",
    ]).describe("StockX top-level category."),
    query: z.string().describe(
        "Model name or colorway within the category. Example: jordan 5",
    ).optional(),
    brand: z.string().regex(BRANDS).describe(
        "Brand slugs, comma-separated. Example: jordan,nike",
    ).optional(),
    gender: z.string().regex(GENDERS).describe(
        "Men, women, kids or unisex, comma-separated. Example: men",
    ).optional(),
    available_now: z.boolean().describe("Only products with an active ask.")
        .optional(),
    below_retail: z.boolean().describe("Only products trading below retail.")
        .optional(),
    sort: z.enum(["featured", "most-active"]).describe("Default featured.")
        .optional(),
    page: z.number().int().min(1).describe("Default 1.").optional(),
    limit: z.number().int().min(1).max(100).describe("Default 20.").optional(),
}).strict();
