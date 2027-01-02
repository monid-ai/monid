import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zShopeeProductDetailScraperBody } from "./schema/inputs.ts";

/**
 * zen-studio/shopee-product-detail-scraper — full Shopee product detail by
 * URL, with an optional per-review add-on. PURE DATA: the async machinery
 * (lifecycle + fromError) is inherited leaf-wise from the apify provider;
 * this doc overrides usage.estimate/evidence because its card has more
 * than one metered line (the generic keying cannot choose — design D27).
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Shopee Product Detail",
        summary: "Get full Shopee product detail by URL — live price, " +
            "per-variant stock, ratings, specs, and shop profile.",
        description: "Fetches one Shopee product per input URL with the " +
            "full detail record: title (and translation), images and " +
            "video, live and pre-discount price with discount percent, " +
            "per-variant stock and availability, units sold (including " +
            "historical and monthly), rating with the 1-5 star " +
            "breakdown and comment count, likes and views, brand and " +
            "condition, category path and breadcrumbs, specifications " +
            "and variant tiers, the shop profile with its rating and " +
            "location, and listing/created timestamps. Markets are " +
            "detected per URL, so mixed-market batches work. Optionally " +
            "fetches recent customer reviews and shop coupons. One row " +
            "per product. Runs asynchronously.",
        docsUrl: "https://apify.com/zen-studio/shopee-product-detail-scraper",
        categories: ["shopee"],
        notes: [
            "At least one Shopee product URL is required — `startUrls` is " +
            "required at the binding so the hold is deducible.",
            "Repeated shop and item pairs in `startUrls` count once, so a " +
            "batch with duplicates settles fewer rows than its estimate.",
            "Products that fail to load are pushed as `_warning` rows: " +
            "they bill the platform's per-row dataset charge but not the " +
            "per-product result line.",
            "With `includeReviews` on, reviews land in a SEPARATE " +
            "`reviews` dataset that this connector's actor-runs path " +
            "never returns; the add-on is evidenced from each product " +
            "row's own `reviewsFetched` counter, which is why the " +
            "estimate promises the requested ceiling (`startUrls` × " +
            "`maxReviewsPerProduct`) before the run and settles the " +
            "actual count after it.",
            "`includeShopVouchers` is not available on free-plan runs and " +
            "slows products in Brazil and Indonesia down.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path,
     *  lower-cased (endpoint paths are lowercase by schema); request.path
     *  carries the Store slug verbatim. */
    endpoint: "/zen-studio/shopee-product-detail-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/zen-studio~shopee-product-detail-scraper/runs",
    },
    // the actor's own published default run timeout is 3600 s
    // (defaultRunOptions.timeoutSecs, 2026-12-15) — twelve times the
    // provider's 300 s budget
    timeouts: { runMs: 3_600_000 },
    input: {
        schema: {
            // one product per URL is the multiplier and the actor has no
            // result cap: the caller states what to scrape (D25). The
            // review knob carries the actor's own published default (100)
            // so the add-on's ceiling is deducible when it is switched on.
            body: zShopeeProductDetailScraperBody
                .required({ startUrls: true })
                .extend({
                    maxReviewsPerProduct: zShopeeProductDetailScraperBody.shape
                        .maxReviewsPerProduct.unwrap().default(100),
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
                result: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "products",
                    // vendor charge event: "result" ("Product")
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-15
                    // (repriced 2026-10-21)
                    consumes: { credit: "default", amount: 0.00699 },
                },
                reviews: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "reviews",
                    description:
                        "the optional per-review add-on — billed only " +
                        "when `includeReviews` is on",
                    // vendor charge event: "reviews" ("Add-on: Customer
                    // reviews")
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
        /** One product per `startUrls` entry, one stored row for each, and
         *  the review add-on at its REQUESTED ceiling when switched on
         *  (the actor bills before saving, so the count is not knowable
         *  pre-run — design D25's floor becomes the promise: startUrls ×
         *  maxReviewsPerProduct). */
        estimate: ({ data }) => {
            const body = data.input.body;
            const products = body.startUrls.length;
            return {
                counts: {
                    result: products,
                    default_dataset_item: products,
                    ...(body.includeReviews === true
                        ? { reviews: products * body.maxReviewsPerProduct }
                        : {}),
                },
            };
        },
        /** OVERRIDES the provider evidence (per-line story for this card):
         *  rows are products plus `_warning` rows (stored, so they bill
         *  the platform line and not the product line), and the review
         *  add-on settles on the product rows' own `reviewsFetched`
         *  counters — the reviews dataset is not on this connector's
         *  path. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const products = rows.filter((row) =>
                utils.json.optionalGet(row, "$._warning") === undefined
            ).length;
            let fetched = 0;
            for (const row of rows) {
                fetched += utils.json.optionalNum(
                    row,
                    "$.reviewsFetched",
                ) ?? 0;
            }
            return {
                counts: {
                    result: products,
                    default_dataset_item: rows.length,
                    ...(data.input.body.includeReviews === true
                        ? { reviews: fetched }
                        : {}),
                },
            };
        },
    },
});
