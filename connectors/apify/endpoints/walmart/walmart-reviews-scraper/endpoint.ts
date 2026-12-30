import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zWalmartReviewsScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/walmart-reviews-scraper — List Walmart Reviews.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "List Walmart Reviews",
        summary: "Scrape Walmart.com customer reviews by item ID or product " +
            "link, with an optional per-product summary row.",
        description:
            "Collects Walmart.com customer reviews for products given by " +
            "item ID or product link, with sort, star-rating, verified-only " +
            "and date filters and a new-reviews-only mode. Returns review " +
            "text, rating, date, seller, photos, videos and the verified " +
            "flag. One row per review, plus an optional summary row per " +
            "product.",
        docsUrl: "https://apify.com/khadinakbar/walmart-reviews-scraper",
        categories: ["walmart", "company-reviews"],
        notes: [
            "includeProductSummary adds one billed product_summary row per " +
            "product; it is off here unless asked (the actor's own default " +
            "is on).",
            "Keyword search mode is retired by the actor: a search-only run " +
            "returns no reviews.",
        ],
    },
    endpoint: "/khadinakbar/walmart-reviews-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~walmart-reviews-scraper/runs",
    },
    input: {
        schema: {
            body: zWalmartReviewsScraperBody.extend({
                // picks which product list is read; published default
                mode: zWalmartReviewsScraperBody.shape.mode.unwrap()
                    .default("itemIds"),
                // the limiting knob, PER PRODUCT ("Most reviews to collect
                // per product"), floored and capped at the published range
                // 1..10000 so the estimate is deducible (D25); default = the
                // actor's published default 100
                maxReviewsPerProduct: zWalmartReviewsScraperBody.shape
                    .maxReviewsPerProduct.unwrap().min(1).max(10000)
                    .default(100),
                // billed add-on (product-summary), off unless asked
                includeProductSummary: zWalmartReviewsScraperBody.shape
                    .includeProductSummary.unwrap().default(false),
            }),
        },
    },
    usage: {
        /** The WHOLE published card (design D29): every charge event the
         *  actor publishes is a line, ids normalize from the event names
         *  (D28), amounts are the Business-tier rates. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-11 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                review_extracted: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "reviews",
                    // vendor charge event: "review-extracted"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-11 GOLD tier
                    consumes: { credit: "default", amount: 0.0002 },
                },
                product_summary: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "product summaries",
                    description: "includeProductSummary, one per product",
                    // vendor charge event: "product-summary"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-11 GOLD tier
                    consumes: { credit: "default", amount: 0.001 },
                },
            },
        },
        /** maxReviewsPerProduct caps each product; the product list is the
         *  one the mode selects (search mode is retired: no products). */
        estimate: ({ data }) => {
            const body = data.input.body;
            const products = body.mode === "productUrls"
                ? (body.productUrls ?? []).length
                : body.mode === "itemIds"
                ? (body.itemIds ?? []).length
                : 0;
            return {
                counts: {
                    review_extracted: body.maxReviewsPerProduct * products,
                    product_summary: body.includeProductSummary ? products : 0,
                },
            };
        },
        /** OVERRIDES the provider evidence: summary rows carry
         *  _type = 'product' (published in the input schema); every other
         *  row is one billed review. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const summaries = rows.filter((row) =>
                utils.json.optionalGet(row, "$._type") === "product"
            ).length;
            return {
                counts: {
                    review_extracted: rows.length - summaries,
                    product_summary: summaries,
                },
            };
        },
    },
});
