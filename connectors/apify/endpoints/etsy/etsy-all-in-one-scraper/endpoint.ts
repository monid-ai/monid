import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEtsyAllInOneScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/etsy-all-in-one-scraper — Scrape Etsy Products, Shops and Reviews.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrape Etsy Products, Shops and Reviews",
        summary:
            "Etsy products, shops and reviews from keywords or Etsy URLs " +
            "in six markets, with optional full product details.",
        description:
            "Searches Etsy by keyword or reads pasted search, product and shop " +
            "URLs in the US, UK, Canada, Australia, Ireland or Germany, and " +
            "returns listings with price, currency, shop, rating and badges. " +
            "Optional switches add full product pages (description, " +
            "materials, tags, variations, shipping), product reviews, a shop " +
            "summary row and a shop's full review history. One row per " +
            "product, shop or review.",
        docsUrl: "https://apify.com/khadinakbar/etsy-all-in-one-scraper",
        categories: ["etsy"],
        notes: [
            "includeProductDetails bills each product as a product-detail " +
            "row; includeReviews (needs details) adds product review rows at no " +
            "extra charge; includeFullReviewHistory adds review-history rows per shop " +
            "URL; includeShopSummary adds one result-item row per shop URL. " +
            "All four default off here (the actor's own default for the shop " +
            "summary is on).",
            "maxResults is a run total split across all search queries.",
        ],
    },
    endpoint: "/khadinakbar/etsy-all-in-one-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~etsy-all-in-one-scraper/runs",
    },
    input: {
        schema: {
            body: zEtsyAllInOneScraperBody.extend({
                // the limiting knobs, floored and capped at the binding so
                // the estimate is deducible (D25); defaults are the actor's
                // published defaults; caps: maxResults and
                // maxReviewHistoryPerShop 1000 are ours (published maximum
                // 5000), maxReviewsPerProduct 100 is published
                maxResults: zEtsyAllInOneScraperBody.shape.maxResults.unwrap()
                    .min(1).max(1000).default(50),
                maxReviewsPerProduct: zEtsyAllInOneScraperBody.shape
                    .maxReviewsPerProduct.unwrap().min(1).max(100).default(10),
                maxReviewHistoryPerShop: zEtsyAllInOneScraperBody.shape
                    .maxReviewHistoryPerShop.unwrap().min(1).max(1000)
                    .default(100),
                // billed add-ons: off unless asked
                includeProductDetails: zEtsyAllInOneScraperBody.shape
                    .includeProductDetails.unwrap().default(false),
                includeReviews: zEtsyAllInOneScraperBody.shape.includeReviews
                    .unwrap().default(false),
                includeShopSummary: zEtsyAllInOneScraperBody.shape
                    .includeShopSummary.unwrap().default(false),
                includeFullReviewHistory: zEtsyAllInOneScraperBody.shape
                    .includeFullReviewHistory.unwrap().default(false),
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
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-24 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                result_item: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "products",
                    description: "listing and shop-summary rows",
                    // vendor charge event: "result-item"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-24 GOLD tier
                    consumes: { credit: "default", amount: 0.0024 },
                },
                product_detail: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "full product details",
                    description: "includeProductDetails",
                    // vendor charge event: "product-detail"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-24 GOLD tier
                    consumes: { credit: "default", amount: 0.0071 },
                },
                review_history: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "shop review-history rows",
                    description: "includeFullReviewHistory, per shop URL",
                    // vendor charge event: "review-history"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-24 GOLD tier
                    consumes: { credit: "default", amount: 0.0031 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            // "Maximum number of results to extract total" — a run total
            const details = body.includeProductDetails;
            const shops = (body.startUrls ?? []).filter((source) =>
                source.url.includes("/shop/")
            ).length;
            // product review rows (includeReviews) are saved without a charge
            // one summary row per shop URL, outside maxResults
            const summaries = body.includeShopSummary ? shops : 0;
            // no search query and no start URL means no product rows;
            // maxResults is a cap, not a quantity
            const sources = (body.searchQueries ?? []).length +
                (body.startUrls ?? []).length;
            const products = sources > 0 ? body.maxResults : 0;
            return {
                counts: {
                    result_item: (details ? 0 : products) + summaries,
                    product_detail: details ? products : 0,
                    review_history: body.includeFullReviewHistory
                        ? shops * body.maxReviewHistoryPerShop
                        : 0,
                },
            };
        },
        /** OVERRIDES the provider evidence: each row's scrape_mode selects
         *  its charge event. "product" bills product-detail, "review_history"
         *  bills review-history, and "listing", "shop" and "shop_summary"
         *  bill result-item. Product review rows (scrape_mode "review") are
         *  saved without a charge. Rows with no scrape_mode, such as the
         *  shared test chain, stay on the line the details switch selects. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body ?? {};
            const details =
                utils.json.optionalGet(body, "$.includeProductDetails") ===
                    true;
            let result_item = 0;
            let product_detail = 0;
            let review_history = 0;
            for (const row of rows) {
                const mode = utils.json.optionalStr(row, "$.scrape_mode") ?? "";
                if (mode === "review") {
                    continue;
                }
                if (mode === "review_history") {
                    review_history++;
                    continue;
                }
                if (mode === "product") {
                    product_detail++;
                    continue;
                }
                if (
                    mode === "listing" || mode === "shop" ||
                    mode === "shop_summary"
                ) {
                    result_item++;
                    continue;
                }
                if (details) {
                    product_detail++;
                } else result_item++;
            }
            return {
                counts: { result_item, product_detail, review_history },
            };
        },
    },
});
