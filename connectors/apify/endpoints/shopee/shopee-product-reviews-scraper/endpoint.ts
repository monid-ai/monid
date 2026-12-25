import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zShopeeProductReviewsScraperBody } from "./schema/inputs.ts";

/**
 * zen-studio/shopee-product-reviews-scraper — the full Shopee review history
 * of one or more products. PURE DATA: the async machinery (lifecycle +
 * fromError) is inherited leaf-wise from the apify provider; this doc
 * overrides usage.estimate/evidence because its card has more than one
 * metered line (the generic keying cannot choose — design D27).
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrape Shopee Product Reviews",
        summary: "Fetch every Shopee review of a product by URL — text, " +
            "stars, sub-ratings, photos, and seller replies.",
        description: "Fetches the customer reviews of one or more Shopee " +
            "products, one row per review: the review text and star " +
            "rating, per-aspect sub-ratings (overall fit, size tags, " +
            "reviewer measurements), buyer photos and videos, the variant " +
            "actually purchased, likes, repeat-purchase and anonymity " +
            "flags, the review and edit timestamps, the reviewer's " +
            "loyalty tier and region, and the seller's reply and " +
            "follow-up. Filters by star rating and by content (written " +
            "comment, photo/video, local rating), and caps reviews per " +
            "product. Markets are detected per URL. Runs asynchronously.",
        docsUrl: "https://apify.com/zen-studio/shopee-product-reviews-scraper",
        categories: ["shopee"],
        notes: [
            "At least one Shopee product URL is required — `startUrls` is " +
            "required at the binding so the hold is deducible.",
            "`maxReviewsPerProduct` is required at the binding and floored " +
            'at 1: the actor documents 0 as "as many as are available" ' +
            "(sometimes many thousands), which no hold can price.",
            "The estimate is the requested ceiling (URLs × reviews per " +
            "product); products with fewer reviews settle lower, and " +
            "filters (`starFilter`, `contentFilter`) reduce the count " +
            "further after the cap is taken.",
            "Duplicate shop and item pairs in `startUrls` count once, so a " +
            "batch with duplicates settles fewer reviews than its estimate.",
            "Products that fail to load are pushed as `_warning` rows: " +
            "they bill the platform's per-row dataset charge but not the " +
            "per-review line.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path,
     *  lower-cased (endpoint paths are lowercase by schema); request.path
     *  carries the Store slug verbatim. */
    endpoint: "/zen-studio/shopee-product-reviews-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/zen-studio~shopee-product-reviews-scraper/runs",
    },
    // the actor's own published default run timeout is 7200 s
    // (defaultRunOptions.timeoutSecs, 2026-12-15) — twenty-four times the
    // provider's 300 s budget
    timeouts: { runMs: 7_200_000 },
    input: {
        schema: {
            // one product per URL is the multiplier; the review cap is the
            // per-product limit the caller states (D25), floored at 1
            // because the actor reads 0 as unbounded
            body: zShopeeProductReviewsScraperBody
                .required({ startUrls: true, maxReviewsPerProduct: true })
                .extend({
                    maxReviewsPerProduct: zShopeeProductReviewsScraperBody.shape
                        .maxReviewsPerProduct.unwrap().min(1),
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
                    // vendor charge event: "apify-actor-start" ($0.008 per
                    // GB, one event at this actor's 1 GB default memory)
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-15
                    consumes: { credit: "default", amount: 0.008 },
                },
                reviews: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "reviews",
                    // vendor charge event: "reviews" ("Customer review")
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-15
                    consumes: { credit: "default", amount: 0.00299 },
                },
                default_dataset_item: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "stored rows",
                    description:
                        "the platform's per-row dataset charge — every " +
                        "pushed row, `_warning` rows included",
                    // vendor charge event: "apify-default-dataset-item"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-15
                    consumes: { credit: "default", amount: 0.00001 },
                },
            },
        },
        /** The requested ceiling: one URL yields at most
         *  `maxReviewsPerProduct` reviews, each of them one stored row
         *  (design D25 — required at the binding, so the hold is
         *  deducible). */
        estimate: ({ data }) => {
            const body = data.input.body;
            const reviews = body.startUrls.length *
                body.maxReviewsPerProduct;
            return {
                counts: { reviews, default_dataset_item: reviews },
            };
        },
        /** OVERRIDES the provider evidence (per-line story for this card):
         *  rows are reviews plus `_warning` rows (stored, so they bill the
         *  platform line and not the review line). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const reviews = rows.filter((row) =>
                utils.json.optionalGet(row, "$._warning") === undefined
            ).length;
            return {
                counts: { reviews, default_dataset_item: rows.length },
            };
        },
    },
});
