import { z } from "zod";

/**
 * khadinakbar/etsy-all-in-one-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~etsy-all-in-one-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zEtsyAllInOneScraperBody = z.object({
    searchQueries: z.array(z.string()).describe(
        "Use this field when the user provides keywords or product names to search (e.g. 'handmade necklace', 'vintage lamp'). Each keyword becomes a separate Etsy search. Do NOT use this when the user provides a specific Etsy URL — use startUrls instead.",
    ).optional(),
    startUrls: z.array(z.object({ url: z.string() })).describe(
        "Use this field when the user provides specific Etsy URLs. Supports search result pages (etsy.com/search?q=...), product pages (etsy.com/listing/ID/...), and shop pages (etsy.com/shop/ShopName). Do NOT use this for keyword searches — use searchQueries instead.",
    ).optional(),
    maxResults: z.number().int().min(1).max(5000).describe(
        "Maximum number of results to extract total. Accepts integers from 1 to 5000 (default 50). For search queries, this is split across all queries. Runs on Apify's free plan are capped at 10 results per run.",
    ).optional(),
    country: z.enum(["US", "GB", "CA", "AU", "IE", "DE"]).describe(
        "Which Etsy country to read: prices, currency and shipping follow this market. US is the default. Choose GB, CA, AU or IE for English pages; DE returns German pages with prices in EUR (badge words such as Star Seller are read in German; labels the Actor cannot read in a language are returned as nu...",
    ).optional(),
    category: z.enum([
        "",
        "jewelry-and-accessories",
        "clothing-and-shoes",
        "home-and-living",
        "wedding-and-party",
        "toys-and-entertainment",
        "art-and-collectibles",
        "craft-supplies-and-tools",
        "vintage",
        "gifts",
        "electronics-and-accessories",
        "bags-and-purses",
        "bath-and-beauty",
    ]).describe(
        "Filter search results to a specific Etsy category. Leave empty to search all categories.",
    ).optional(),
    sortOrder: z.enum([
        "most_relevant",
        "lowest_price",
        "highest_price",
        "recently_listed",
    ]).describe(
        "Order Etsy uses for search results: most relevant, lowest or highest price, or most recently listed. Pair it with a category and price range to focus on one market slice.",
    ).optional(),
    minPrice: z.string().describe(
        "Only return products priced at or above this value, in the currency of the chosen Etsy country (USD for the US, GBP for the UK, EUR for Germany). Leave empty for no minimum.",
    ).optional(),
    maxPrice: z.string().describe(
        "Only return products priced at or below this value, in the currency of the chosen Etsy country (USD for the US, GBP for the UK, EUR for Germany). Leave empty for no maximum.",
    ).optional(),
    freeShippingOnly: z.boolean().describe(
        "When enabled, only returns products that offer free shipping.",
    ).optional(),
    onSaleOnly: z.boolean().describe(
        "When enabled, only returns products currently on sale with a discounted price.",
    ).optional(),
    includeProductDetails: z.boolean().describe(
        "When enabled, visits each product page to extract full description, materials list, tags, all images, variations (size/color options), shipping origin, and processing time. Slower but much richer data. Recommended for product research and competitor analysis.",
    ).optional(),
    includeReviews: z.boolean().describe(
        "When enabled, scrapes customer reviews for each product. Requires includeProductDetails to be enabled. Use this for sentiment analysis, customer feedback research, and quality assessment.",
    ).optional(),
    maxReviewsPerProduct: z.number().int().min(1).max(100).describe(
        "Maximum number of reviews to scrape per product listing. Accepts integers from 1 to 100 (default 10). Only applies when includeReviews is enabled.",
    ).optional(),
    includeShopSummary: z.boolean().describe(
        "When a start URL is a shop page (etsy.com/shop/ShopName), also save one summary row about the shop: owner, location, rating, review count, exact sales, admirers, years on Etsy, number of listings and latest activity. It is charged like one normal result row and does not count toward Max Results. ...",
    ).optional(),
    includeFullReviewHistory: z.boolean().describe(
        "Optional, OFF by default. When a start URL is a shop page (etsy.com/shop/ShopName), also save the shop's full review history: every review across all its listings, newest first, with rating, text, date, reviewer, photos, seller reply and the listing it is about. Each review row is charged as one...",
    ).optional(),
    maxReviewHistoryPerShop: z.number().int().min(1).max(5000).describe(
        'Upper limit of review-history rows saved per shop when "Add Full Shop Review History" is on. Accepts integers from 1 to 5000 (default 100). Etsy shows 14 reviews per page.',
    ).optional(),
});
