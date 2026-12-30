import { z } from "zod";

/**
 * khadinakbar/aliexpress-all-in-one-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~aliexpress-all-in-one-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zAliexpressAllInOneScraperBody = z.object({
    searchQuery: z.string().describe(
        "One keyword to search on AliExpress, for example 'wireless earbuds'. Returns product cards: title, price, discount, rating, orders sold, image, link. For many keywords at once use 'Search keywords (many)'. Leave empty when you give product links, product IDs, images or a seller instead. At most...",
    ).optional(),
    searchQueries: z.array(z.string()).describe(
        "Several keywords in one run, one per line. Each keyword gets up to 'Max results' products. Up to 50 keywords.",
    ).optional(),
    imageUrls: z.array(z.string()).describe(
        "Links to product photos (JPG, PNG or WebP, up to 4 MB each). For each photo the Actor runs AliExpress's own image search and returns visually similar products, up to 60 per photo and at most 'Max results'. Up to 20 images. Each product is one listing row.",
    ).optional(),
    startUrls: z.array(z.object({ url: z.string() })).describe(
        "AliExpress product links (https://www.aliexpress.com/item/100500XXXXXXXXX.html), short share links (https://a.aliexpress.com/_xxxx or s.click.aliexpress.com), store links (https://www.aliexpress.com/store/1105233629) or search links (https://www.aliexpress.com/w/wholesale-...html). Up to 1000 links.",
    ).optional(),
    productIds: z.array(z.string()).describe(
        "AliExpress product numbers (the long number in a product link), one per line. Same result as pasting the product links. Up to 1000.",
    ).optional(),
    sellerSources: z.array(z.string()).describe(
        "Get a seller's product catalog and profile. Paste a bare store link (https://www.aliexpress.com/store/1105233629), any product link or ID from that seller, or a 'storeId:sellerId' pair. Each seller returns one profile row plus its products, up to 'Max results' per seller. Up to 50 sellers.",
    ).optional(),
    maxResults: z.number().int().min(1).max(5000).describe(
        "Most product records per keyword, image or seller (cards or products), from 1 to 5000. For product links and IDs it is the total. Reviews are counted separately under 'Max reviews per product'. The run stops at this number, so it is also your cost ceiling.",
    ).optional(),
    sort: z.enum(["default", "orders", "price_asc", "price_desc"]).describe(
        "Order for keyword searches. 'Most orders' gives the bestseller list for the keyword.",
    ).optional(),
    minPrice: z.number().describe(
        "Lowest price to include in keyword searches, in the currency of the ship-to country. Optional.",
    ).optional(),
    maxPrice: z.number().describe(
        "Highest price to include in keyword searches, in the currency of the ship-to country. Optional.",
    ).optional(),
    freeShipping: z.boolean().describe(
        "Keep only products with free shipping in keyword searches.",
    ).optional(),
    choice: z.boolean().describe(
        "Keep only products with the AliExpress Choice badge in keyword searches.",
    ).optional(),
    shipFrom: z.string().describe(
        "Keep only products sent from a warehouse in this country, as a two-letter code, for example US, ES or FR. Leave empty for all warehouses.",
    ).optional(),
    minOrders: z.number().int().min(0).max(10000000).describe(
        "Keep only products with at least this many orders sold. Products with no sold count are left out when this is set. From 0 to 10000000.",
    ).optional(),
    minRating: z.number().describe(
        "Keep only products rated at least this many stars, from 0 to 5. Products with no rating are left out when this is set.",
    ).optional(),
    searchFilters: z.array(z.string()).describe(
        "AliExpress filter codes for the keyword search, for example '3117-4151034' for Material: Ceramic or 'filterCode:4StarRating' for 4 stars and up. Each search's RUN_SUMMARY lists the codes available for that keyword. Up to 20 codes.",
    ).optional(),
    keywordSuggestions: z.boolean().describe(
        "Also return AliExpress's search suggestions for each keyword (what shoppers type). Each suggestion is one listing row. Default off.",
    ).optional(),
    detailedItems: z.boolean().describe(
        "Open each product for full details: specifications, every variant with price and stock, image gallery, seller, shipping options and package size. Billed at the 'Detailed AliExpress product' rate only when the product really has specifications or variants; otherwise the product is returned as a p...",
    ).optional(),
    includeDescription: z.boolean().describe(
        "With full product details on, also return the seller's long description text and its images. One extra lookup per product, no extra charge. Default off.",
    ).optional(),
    includePageExtras: z.boolean().describe(
        "With full product details on, extract available store coupons, tax notes, size charts and bundle/bulk deals when exposed on the product payload (capped at 5 products per run in preview mode until the dedicated paid add-on event is active). Default off.",
    ).optional(),
    extraShipCountries: z.array(z.string()).describe(
        "With full product details on, also return shipping options (fee, method, delivery dates, ships from) for these two-letter country codes, for example DE, GB. Each country is one listing row per product. Up to 10 countries.",
    ).optional(),
    includeReviews: z.boolean().describe(
        "Also collect customer reviews for each product (rating, text, translation, buyer country, date, purchased variant, photos, helpful votes, seller reply, follow-up review). Each review is one row billed at the listing rate. Default false.",
    ).optional(),
    maxReviews: z.number().int().min(1).max(1000).describe(
        "Most reviews to collect for each product when reviews are on, from 1 to 1000. Default 20.",
    ).optional(),
    reviewRating: z.number().int().min(1).max(5).describe(
        "Collect only reviews with exactly this number of stars (1 to 5). Leave empty for all reviews.",
    ).optional(),
    reviewsWithPhotos: z.boolean().describe(
        "Keep only reviews that include buyer photos.",
    ).optional(),
    reviewsNewestFirst: z.boolean().describe(
        "Read up to 500 reviews per product and return the newest ones first. Default off (AliExpress's own order).",
    ).optional(),
    reviewsFrom: z.string().describe(
        "Keep only reviews written on or after this date (YYYY-MM-DD).",
    ).optional(),
    reviewsTo: z.string().describe(
        "Keep only reviews written on or before this date (YYYY-MM-DD).",
    ).optional(),
    reviewKeywords: z.array(z.string()).describe(
        "Keep only reviews whose text contains at least one of these words (not case sensitive). Up to 20 words.",
    ).optional(),
    reviewVariant: z.string().describe(
        "Keep only reviews for a variant whose name contains this text, for example 'black' or 'XL'. At most 100 characters.",
    ).optional(),
    reviewCountries: z.array(z.string()).describe(
        "Keep only reviews from buyers in these two-letter countries, for example US, FR. Up to 50 countries.",
    ).optional(),
    reviewLanguages: z.array(z.string()).describe(
        "Keep only reviews first written in these two-letter languages, for example en, es, fr. Up to 20 languages.",
    ).optional(),
    reviewsTextOnly: z.boolean().describe(
        "Leave out star-only reviews with no written text.",
    ).optional(),
    reviewSummary: z.boolean().describe(
        "With reviews on, add one summary row per product: star split, positive, neutral and negative counts, AliExpress review tags with counts, and counts by country, variant and month of the reviews collected. Each summary is one listing row. Default off.",
    ).optional(),
    includeReviewSentiment: z.boolean().describe(
        "With reviews on, classify each review's written text as positive, neutral or negative with a score from -1 to 1 (falls back to star-based sentiment when a review has no text). Default off.",
    ).optional(),
    hideBuyerDetails: z.boolean().describe(
        "Leave buyer names out of review rows.",
    ).optional(),
    onlyNew: z.boolean().describe(
        "For schedules: skip products and reviews already returned by an earlier run with the same 'Monitor name'. Skipped items are not charged. Default off.",
    ).optional(),
    monitorName: z.string().describe(
        "Name that links scheduled runs for 'Only new since last run'. Use letters, numbers and dashes, at most 40 characters. Default 'default'.",
    ).optional(),
    site: z.enum([
        "aliexpress.com",
        "aliexpress.us",
        "de.aliexpress.com",
        "fr.aliexpress.com",
        "es.aliexpress.com",
        "it.aliexpress.com",
        "pt.aliexpress.com",
        "ru.aliexpress.com",
    ]).describe(
        "Which AliExpress regional domain to use (global, US, DE, FR, ES, IT, PT, RU). Regional domains run through the fast multi-layer web route in their local currency and language. Default 'aliexpress.com'.",
    ).optional(),
    shipCountry: z.string().describe(
        "Two-letter country code used for shipping and prices, for example US, GB, DE. Prices come back in the currency AliExpress shows for that country. Default US.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Used only by the backup browser route. Most runs never use it. Leave the default.",
    ).optional(),
});
