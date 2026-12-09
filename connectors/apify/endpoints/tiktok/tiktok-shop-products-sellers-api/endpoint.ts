import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTiktokShopProductsSellersApiBody } from "./schema/inputs.ts";
import { zTiktokShopProductsSellersApiOutput } from "./schema/output.ts";

/**
 * studio001/tiktok-shop-products-sellers-api — TikTok Shop Products & Sellers.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start path
 * (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Shop Products & Sellers",
        summary:
            "Extract TikTok Shop US products, prices, sold counts, SKU stock, " +
            "reviews, and seller metrics across categories, keywords, stores, " +
            "or direct product URLs.",
        description:
            "Extracts structured TikTok Shop US product and seller records " +
            "without a browser (256 MB RAM HTTP/2 SSR). Supports six modes: " +
            "category listings, keyword search, direct product detail pages " +
            "(SKUs, stock counts, seller followers/sales, review samples), " +
            "seller storefronts, US L1 category taxonomy, and auto-routing " +
            "from supplied inputs, plus optional sold-count and rating " +
            "filters. For a single synchronous page scrape, see " +
            "mrscraper#tiktok/search and mrscraper#tiktok/product.",
        docsUrl: "https://apify.com/studio001/tiktok-shop-products-sellers-api",
        categories: ["tiktok-shop"],
        notes: [
            "Zero-browser 256 MB RAM actor — typical runs finish well under " +
            "the 300 s default timeout.",
            "Billing: listing rows (category, keyword, store, catalog) bill " +
            "product_scraped ($0.0024); direct product mode or " +
            "includeProductDetails=true bills product_detail_scraped " +
            "($0.0045). Empty, blocked, or invalid targets emit error rows " +
            "at $0 item charge (only the $0.00005 actor start fee applies).",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path. */
    endpoint: "/studio001/tiktok-shop-products-sellers-api",
    request: {
        method: "POST",
        path: "/v2/acts/studio001~tiktok-shop-products-sellers-api/runs",
    },
    input: {
        schema: {
            // Pin the actor's verified published defaults for the knobs
            // usage.estimate reads (D25).
            body: zTiktokShopProductsSellersApiBody.extend({
                mode: zTiktokShopProductsSellersApiBody.shape.mode.unwrap()
                    .default("category"),
                includeProductDetails: zTiktokShopProductsSellersApiBody.shape
                    .includeProductDetails.unwrap().default(false),
                maxProductsPerTarget: zTiktokShopProductsSellersApiBody.shape
                    .maxProductsPerTarget.unwrap().default(10),
            }),
        },
    },
    output: { schema: zTiktokShopProductsSellersApiOutput },
    usage: {
        /** The WHOLE published card (design D29): every charge event the
         *  actor publishes is a line, ids normalize from the event names
         *  (D28), amounts are the Business-tier (GOLD) rates. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.00005 },
                },
                product_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "products",
                    // vendor charge event: "product-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.0024 },
                },
                product_detail_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "product details",
                    // vendor charge event: "product-detail-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.0045 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            const cats = body.categoryUrls?.length ?? 0;
            const queries = body.queries?.length ?? 0;
            const products = body.productUrls?.length ?? 0;
            const stores = body.storeUrls?.length ?? 0;
            let effectiveMode = body.mode;
            if (effectiveMode === "auto") {
                effectiveMode = products > 0
                    ? "product"
                    : stores > 0
                    ? "store"
                    : queries > 0
                    ? "keyword"
                    : "category";
            }
            if (effectiveMode === "product") {
                return { counts: { product_detail_scraped: products } };
            }
            if (effectiveMode === "categories_catalog") {
                return {
                    counts: { product_scraped: body.maxProductsPerTarget },
                };
            }
            const targetCount = effectiveMode === "store"
                ? stores
                : effectiveMode === "keyword"
                ? queries
                : (cats > 0 ? cats : 1);
            const count = targetCount * body.maxProductsPerTarget;
            return body.includeProductDetails
                ? { counts: { product_detail_scraped: count } }
                : { counts: { product_scraped: count } };
        },
        /** Excludes zero-charge error rows (status !== "ok") and splits
         *  product_detail rows from listing/catalog rows. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body ?? {};
            const defaultDetail =
                utils.json.optionalStr(body, "$.mode") === "product" ||
                utils.json.optionalGet(body, "$.includeProductDetails") ===
                    true;
            let products = 0;
            let details = 0;
            for (const row of rows) {
                const status = utils.json.optionalStr(row, "$.status");
                if (status !== undefined && status !== "ok") continue;
                const recordType = utils.json.optionalStr(row, "$.record_type");
                if (
                    recordType === "product_detail" ||
                    (recordType === undefined && defaultDetail)
                ) {
                    details += 1;
                } else {
                    products += 1;
                }
            }
            return {
                counts: {
                    ...(products > 0 || (details === 0 && !defaultDetail)
                        ? { product_scraped: products }
                        : {}),
                    ...(details > 0 || (products === 0 && defaultDetail)
                        ? { product_detail_scraped: details }
                        : {}),
                },
            };
        },
    },
});
