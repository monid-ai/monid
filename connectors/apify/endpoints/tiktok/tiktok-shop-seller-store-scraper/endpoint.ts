import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTiktokShopSellerStoreScraperBody } from "./schema/inputs.ts";
import { zTiktokShopSellerStoreScraperOutput } from "./schema/output.ts";

/**
 * studio001/tiktok-shop-seller-store-scraper — TikTok Shop Seller Store.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start path
 * (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Shop Seller Store",
        summary: "Audit TikTok Shop US seller storefronts with shop metrics, " +
            "catalog stats, and optional deep PDP SKU/stock enrichment.",
        description: "Extracts TikTok Shop US seller storefront profiles " +
            "(shop_sold_count, followers, shop rating, active product count, " +
            "catalog price/discount summary) and storefront product catalogs " +
            "from store URLs or numeric seller IDs at 256 MB RAM without a " +
            "browser. Optionally enriches each product with full PDP SKU " +
            "variants, inventory stock, specifications, and buyer reviews.",
        docsUrl: "https://apify.com/studio001/tiktok-shop-seller-store-scraper",
        categories: ["tiktok-shop"],
        notes: [
            "Zero-browser 256 MB RAM actor — typical runs finish well under " +
            "the 300 s default timeout.",
            "Billing: storefront items bill store_product_scraped ($0.0018); " +
            "items enriched via includeSkuDetails=true bill " +
            "store_pdp_enriched ($0.0038) when PDP enrichment succeeds (and " +
            "fall back to store_product_scraped otherwise). Failed or " +
            "blocked storefronts emit error rows at $0 item charge (only the " +
            "$0.00005 actor start fee applies).",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path. */
    endpoint: "/studio001/tiktok-shop-seller-store-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/studio001~tiktok-shop-seller-store-scraper/runs",
    },
    input: {
        schema: {
            // Pin the actor's verified published defaults for the cap and
            // enrichment switch read by usage.estimate (D25).
            body: zTiktokShopSellerStoreScraperBody.extend({
                maxProductsPerStore: zTiktokShopSellerStoreScraperBody.shape
                    .maxProductsPerStore.unwrap().default(20),
                includeSkuDetails: zTiktokShopSellerStoreScraperBody.shape
                    .includeSkuDetails.unwrap().default(false),
            }),
        },
    },
    output: { schema: zTiktokShopSellerStoreScraperOutput },
    usage: {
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
            const stores = body.storeUrls.length;
            const count = (stores > 0 ? stores : 1) * body.maxProductsPerStore;
            return body.includeSkuDetails
                ? { counts: { store_pdp_enriched: count } }
                : { counts: { store_product_scraped: count } };
        },
        /** Excludes zero-charge error rows and separates PDP-enriched items
         *  (record_type="store_pdp_enriched") from base storefront items. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body ?? {};
            const wantEnriched =
                utils.json.optionalGet(body, "$.includeSkuDetails") === true;
            let base = 0;
            let enriched = 0;
            for (const row of rows) {
                const status = utils.json.optionalStr(row, "$.status");
                if (status !== undefined && status !== "ok") continue;
                const recordType = utils.json.optionalStr(row, "$.record_type");
                if (
                    recordType === "store_pdp_enriched" ||
                    (recordType === undefined && wantEnriched)
                ) {
                    enriched += 1;
                } else {
                    base += 1;
                }
            }
            return {
                counts: {
                    ...(base > 0 || (enriched === 0 && !wantEnriched)
                        ? { store_product_scraped: base }
                        : {}),
                    ...(enriched > 0 || (base === 0 && wantEnriched)
                        ? { store_pdp_enriched: enriched }
                        : {}),
                },
            };
        },
    },
});
