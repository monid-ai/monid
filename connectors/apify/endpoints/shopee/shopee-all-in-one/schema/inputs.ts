import { z } from "zod";

/**
 * xtracto/shopee-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/xtracto~shopee-scraper/builds/default →
 * actorDefinition.input) on 2026-12-15 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 *
 * Curated: `minPrice` / `maxPrice` carry a `.min(0)` floor. A negative
 * amount is not a value of the actor's integer price filter, so the floor
 * belongs in the mirror rather than the binding (the PR #31 apollo rule).
 */
export const zShopeeAllInOneBody = z.object({
    country: z.enum([
        "id",
        "sg",
        "my",
        "th",
        "ph",
        "vn",
        "br",
        "tw",
        "mx",
        "co",
        "cl",
    ]).describe(
        "Shopee regional site. Notes: (1) mode=category is NOT available for Colombia (co) and Chile (cl) — these regions do not expose category pages publicly. (2) mode=detail and fetchDetail=true return full product information (description, brand, all variants, attributes, image gallery) only for id/sg...",
    ).optional(),
    mode: z.enum(["keyword", "url", "detail", "category", "shop"]).describe(
        "Choose what to scrape: • **Keyword search** — search products by keyword • **Any Shopee URL** — paste any Shopee link, auto-detected • **Product detail** — get product data (title, price, categories, breadcrumb, seller) by Shop ID + Item ID • **Category page** — scrape all products in a category ...",
    ),
    keyword: z.string().describe(
        'Keyword to search for (e.g. "laptop gaming", "iphone 15"). Required when mode = keyword.',
    ).optional(),
    sort: z.enum(["relevancy", "sales", "newest", "price_asc", "price_desc"])
        .describe("Sort order for keyword search results.").optional(),
    maxProducts: z.number().int().min(1).max(500).describe(
        "Maximum number of products to collect. Shopee shows ~40 per page; the scraper auto-paginates to reach this limit.",
    ).optional(),
    minPrice: z.number().int().min(0).describe(
        "Minimum price in local currency (e.g. 100000 for IDR 100.000). Leave empty for no minimum. Only applies to keyword search.",
    ).optional(),
    maxPrice: z.number().int().min(0).describe(
        "Maximum price in local currency. Leave empty for no maximum. Only applies to keyword search.",
    ).optional(),
    url: z.string().describe(
        "Any Shopee URL — product page, search results, category, or shop. Required when mode = url.",
    ).optional(),
    shopId: z.string().describe(
        "Numeric seller shop ID (entered as text to preserve every digit). Required when mode = detail. Example: 196846900",
    ).optional(),
    itemId: z.string().describe(
        "Numeric product item ID (entered as text to preserve every digit — number fields round off long IDs). Required when mode = detail. Example: 11089699432",
    ).optional(),
    category: z.string().describe(
        "Category slug or full URL. Example: /Laptop-cat.11044364.11044440. Required when mode = category.",
    ).optional(),
    shop: z.string().describe(
        "Shop username (e.g. xiaomi.sg) or numeric Shop ID. Required when mode = shop.",
    ).optional(),
    fetchDetail: z.boolean().describe(
        "If enabled, each product card from keyword/category/shop/url mode is enriched with the detail fields still reachable over HTTP: price_min/price_max, availability, categories + cat_id + breadcrumb, and full seller/shop info. Uses more requests and takes longer. Note: description, brand, variants a...",
    ).optional(),
    delay: z.number().describe(
        "Minimum delay between HTTP requests. Increase if you hit rate limits; decrease for faster scraping. Default 1.0s is safe for most runs.",
    ).optional(),
});
