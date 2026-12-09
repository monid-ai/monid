import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTiktokShopSellerStoreScraperBody } from "./schema/inputs.ts";
import { zTiktokShopSellerStoreScraperOutput } from "./schema/output.ts";

/**
 * studio001/tiktok-shop-seller-store-scraper — Scrape TikTok Shop Seller Storefront.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start path
 * (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrape TikTok Shop Seller Storefront",
        summary:
            "Extract TikTok Shop US seller storefront metrics, full product catalogs, and optional PDP SKU/stock enrichment.",
        description: "Extracts TikTok Shop US seller storefront profiles " +
            "(shop_sold_count, follower count, seller rating, video count) " +
            "and their product catalog (titles, sale/list prices, discounts, " +
            "sold counts, ratings) from storefront URLs (/us/store/...) or " +
            "numeric seller IDs. Set includeSkuDetails=true to enrich each " +
            "catalog item with its full PDP page: SKU variants, stock " +
            "counts, specifications, and verified buyer review samples. One " +
            "row per store product. For category-wide best-seller rankings " +
            "instead of a specific seller, use " +
            "apify#studio001/tiktok-shop-best-sellers-scraper.",
        docsUrl: "https://apify.com/studio001/tiktok-shop-seller-store-scraper",
        categories: ["tiktok-shop"],
        notes: [
            "US TikTok Shop only (shop.tiktok.com/us/store/...).",
            "Billing: one actor-start event ($0.00005) per run plus either " +
            "store-product-scraped ($0.0018) per catalog product or " +
            "store-pdp-enriched ($0.0038) when includeSkuDetails=true and " +
            "PDP enrichment succeeds (falls back to store-product-scraped " +
            "if PDP fetch fails). Error rows (status != 'ok') are " +
            "zero-charged.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path,
     *  lower-cased; request.path carries the Store slug verbatim. */
    endpoint: "/studio001/tiktok-shop-seller-store-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/studio001~tiktok-shop-seller-store-scraper/runs",
    },
    input: {
        schema: {
            body: zTiktokShopSellerStoreScraperBody.extend({
                // limiting knob and enrichment gate at VERIFIED published
                // actor defaults (D25)
                maxProductsPerStore: zTiktokShopSellerStoreScraperBody.shape
                    .maxProductsPerStore.unwrap().default(20),
                includeSkuDetails: zTiktokShopSellerStoreScraperBody.shape
                    .includeSkuDetails.unwrap().default(false),
            }),
        },
    },
    // Published dataset-item schema (design D29): passthrough DOCUMENTATION.
    output: { schema: zTiktokShopSellerStoreScraperOutput },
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
                store_product_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "store products",
                    // vendor charge event: "store-product-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.0018 },
                },
                store_pdp_enriched: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "PDP-enriched products",
                    // vendor charge event: "store-pdp-enriched"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.0038 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            const total = body.maxProductsPerStore * body.storeUrls.length;
            return {
                counts: body.includeSkuDetails
                    ? { store_pdp_enriched: total }
                    : { store_product_scraped: total },
            };
        },
        /** OVERRIDES the provider evidence: splits status='ok' rows between
         *  store_pdp_enriched (record_type='store_pdp_enriched') and
         *  store_product_scraped; error rows settle at zero. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            let scraped = 0;
            let enriched = 0;
            for (const row of rows) {
                const status = utils.json.optionalGet(row, "$.status");
                if (status !== undefined && status !== "ok") continue;
                const recordType = utils.json.optionalStr(
                    row,
                    "$.record_type",
                );
                if (recordType === "store_pdp_enriched") {
                    enriched += 1;
                } else {
                    scraped += 1;
                }
            }
            return {
                counts: {
                    ...(scraped > 0 ? { store_product_scraped: scraped } : {}),
                    ...(enriched > 0 ? { store_pdp_enriched: enriched } : {}),
                },
            };
        },
    },
});
