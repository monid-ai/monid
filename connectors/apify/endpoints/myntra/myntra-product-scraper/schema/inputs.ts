import { z } from "zod";

/**
 * khadinakbar/myntra-product-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~myntra-product-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zMyntraProductScraperBody = z.object({
    search: z.string().describe(
        "Free-text keyword run against Myntra search (e.g. 'nike running shoes', 'women kurta'). Returns paginated product cards. Leave empty if you are using Start URLs or Product IDs instead. NOT a URL — for a specific listing page use Start URLs.",
    ).optional(),
    searches: z.array(z.string()).describe(
        "Several keywords in one run (e.g. 'nike running shoes', 'women kurta'). Each is searched separately and duplicates are removed. Use this instead of Search keyword when you have a list. Leave empty if you use Start URLs or Product IDs.",
    ).optional(),
    startUrls: z.array(z.string()).describe(
        "Myntra listing/category URLs (e.g. https://www.myntra.com/men-tshirts) or product URLs (ending in //buy). Each is auto-detected: listing pages are paginated, product pages return full detail. NOT for free-text search — use Search keyword for that.",
    ).optional(),
    productIds: z.array(z.string()).describe(
        "Bare numeric Myntra product/style IDs (6 to 9 digits, e.g. '45394022') to scrape full product-detail records. Each ID is resolved directly to its detail page. NOT brand names — these must be numeric IDs from a product URL.",
    ).optional(),
    sort: z.enum([
        "relevance",
        "popularity",
        "new",
        "price_low",
        "price_high",
        "discount",
        "rating",
    ]).describe(
        "Order of results: relevance (default), popularity, new, price_low, price_high, discount or rating. Applies to keyword searches and listing URLs.",
    ).optional(),
    gender: z.enum(["", "men", "women", "boys", "girls"]).describe(
        "Optional gender filter for searches and listings: all (default), men, women, boys, or girls. Applied directly via Myntra listing URL filters.",
    ).optional(),
    brands: z.array(z.string()).describe(
        "Optional brand names to keep, spelled as Myntra spells them (e.g. 'Nike', 'Puma'). Applied via Myntra URL filters; leave empty for all brands.",
    ).optional(),
    colours: z.array(z.string()).describe(
        "Optional primary colour filters (e.g. 'Black', 'Blue', 'White', 'Grey'). Applied via Myntra listing URL filters; leave empty for all colours.",
    ).optional(),
    sizes: z.array(z.string()).describe(
        "Optional size filters as Myntra lists them (e.g. 'M', 'L', 'XL' for apparel or 'UK8', 'UK9' for shoes). Applied via Myntra listing URL filters; leave empty for all sizes.",
    ).optional(),
    minPrice: z.number().int().min(0).max(500000).describe(
        "Optional minimum selling price in Indian rupees (minimum 0, maximum 500000). Applied via Myntra range filters.",
    ).optional(),
    maxPrice: z.number().int().min(1).max(500000).describe(
        "Optional maximum selling price in Indian rupees (minimum 1, maximum 500000). Applied via Myntra range filters.",
    ).optional(),
    minDiscount: z.number().int().min(10).max(90).describe(
        "Optional minimum discount percentage to keep (minimum 10, maximum 90, e.g. 30 for 30% OFF and above). Applied via Myntra range filters.",
    ).optional(),
    minRating: z.number().describe(
        "Optional minimum average star rating to keep (minimum 1, maximum 5, e.g. 4 for 4 stars and above). Applied via Myntra range filters.",
    ).optional(),
    maxItems: z.number().int().min(1).max(50000).describe(
        "Maximum number of product records to save across all inputs (minimum 1, maximum 50000, default 100). Free-plan runs are capped at 10 rows per run. Larger paid runs automatically scale memory (256/512/1024 MB) and workers (4/8/12) and split by price bands past 1,200 results.",
    ).optional(),
    enrichDetails: z.boolean().describe(
        "When enabled, each search or listing result is followed to its full product page for sizes, sellers, specs, resolved images, offers and description (billed at the detail rate). Defaults to false. Ignored for Product IDs, which always return full detail.",
    ).optional(),
    deepSearch: z.boolean().describe(
        "Myntra caps one sorted view at ~400-500 items and basic slicing around ~1,200. When enabled (default) and Max products exceeds one view, the Actor automatically splits searches across adaptive price bands, sort orders, and brands and removes duplicates.",
    ).optional(),
    includeReviews: z.boolean().describe(
        "Optional paid switch (OFF by default). When enabled and the reviews pricing event is active, fetches verified customer reviews for scraped product IDs/details as separate review records. Cleanly skipped without extra charges until the reviews event is live.",
    ).optional(),
    maxReviewsPerProduct: z.number().int().min(1).max(50).describe(
        "Maximum customer reviews to save per product when Include customer reviews is enabled (minimum 1, maximum 50, default 12).",
    ).optional(),
    pincode: z.string().describe(
        "Indian 6-digit delivery pincode used for price and stock context (e.g. '110001' for Delhi). Defaults to 110001.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Proxy used for requests. Defaults to Apify Proxy (datacenter primary with automatic multi-layer failover if blocked). Keep the default setting; disabling proxy falls back to Apify Proxy automatically.",
    ).optional(),
});
