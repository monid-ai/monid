import { z } from "zod";

/**
 * khadinakbar/walmart-reviews-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~walmart-reviews-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zWalmartReviewsScraperBody = z.object({
    mode: z.enum(["itemIds", "productUrls", "search"]).describe(
        "How you give the products. 'itemIds' (default): numeric Walmart item IDs. 'productUrls': Walmart product links. 'search' is retired: Walmart closes its search pages to automated readers, so a run with only search words ends with a plain message and no charge. Use item IDs or links instead.",
    ).optional(),
    itemIds: z.array(z.string()).describe(
        "Numeric Walmart item IDs, for example '17835006350': the number at the end of a walmart.com/ip/... link. Used when mode = itemIds. Each product's reviews are paged up to Max reviews per product.",
    ).optional(),
    productUrls: z.array(z.string()).describe(
        "Walmart product links, for example 'https://www.walmart.com/ip/Apple-AirPods-Pro-3/17835006350'. Used when mode = productUrls. The item ID is read from the link; a link without an ID is opened once to find it.",
    ).optional(),
    maxReviewsPerProduct: z.number().int().min(1).max(10000).describe(
        "Most reviews to collect per product (each saved review is one review event; see the Pricing tab). Reviews are paged newest-first by default until this cap or until the product has no more written reviews. Default 100, up to 10,000. About 1,000 reviews take a few minutes; allow a longer run timeou...",
    ).optional(),
    sortReviews: z.enum([
        "mostRecent",
        "mostHelpful",
        "highestRating",
        "lowestRating",
        "mostRelevant",
    ]).describe(
        "Order in which reviews are collected per product. 'mostRecent' (default) returns newest first — best for monitoring fresh sentiment. 'mostHelpful' returns the highest-voted reviews. 'highestRating' / 'lowestRating' surface the best/worst first. 'mostRelevant' uses Walmart's default ranking.",
    ).optional(),
    ratingFilter: z.enum(["all", "5", "4", "3", "2", "1"]).describe(
        "Keep only reviews with this exact star rating. 'all' (default) keeps every rating. '5'..'1' ask Walmart for just that star bucket, which is faster and cheaper than filtering afterwards, and each row is re-checked so the filter is always exact. Useful for mining 1-star complaints or 5-star praise.",
    ).optional(),
    verifiedOnly: z.boolean().describe(
        "When true, keeps only reviews marked as a verified purchase. Other reviews are skipped and never charged. Combine with the star rating filter, for example verified 1-star complaints. Defaults to false.",
    ).optional(),
    reviewsSince: z.string().describe(
        "Keep only reviews submitted on or after this date (YYYY-MM-DD, for example 2026-01-31). With the default 'Most recent' sort the Actor stops paging as soon as it reaches older reviews, so a date cutoff also makes the run shorter; with any other sort it must read the whole list. Older reviews are n...",
    ).optional(),
    onlyNewReviews: z.boolean().describe(
        "For scheduled monitoring. When true, reviews already delivered by an earlier run of this Actor on your account are skipped and never charged, and, with the 'Most recent' sort, paging stops once a page has nothing new. The list of seen review IDs is kept in a Key-Value Store named walmart-reviews-...",
    ).optional(),
    includeProductSummary: z.boolean().describe(
        "When true (default), add one row per product (_type = 'product') with the overall rating, total review count, 1-5 star split, recommended percentage, feature scores, Walmart's AI review summary, and quality numbers worked out from the delivered reviews (share verified, share incentivized, share w...",
    ).optional(),
    includeProductDetails: z.boolean().describe(
        "When true, each product's own Walmart page is read once and its facts are added to the product summary row as productDetails: current and list price, sale flag, in stock, brand, model, UPC, category, seller name and type (Walmart or marketplace), pickup and shipping, images and a short descriptio...",
    ).optional(),
    maxPagesPerProduct: z.number().int().min(0).max(2000).describe(
        "Safety limit on how many review pages (10 reviews each) are read for one product. Leave at 0 (automatic): the Actor then stops a product after about 25 pages in a row with no matching review, or when it has read roughly four times the pages your review cap needs. Raise it only for a filtered run ...",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "How the Actor reaches Walmart. Default: Apify datacenter proxy. The Actor only reads Walmart's public review pages, asks once per page plus one retry on the same address, and never switches address after a refusal; a page still refused is read from a licensed backup review data service (fewer fie...",
    ).optional(),
});
