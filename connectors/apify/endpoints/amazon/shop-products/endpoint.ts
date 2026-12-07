import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zShopProductsBody } from "./schema/inputs.ts";
import { zShopProductsOutput } from "./schema/output.ts";

/**
 * AdmiralCapy/shop-products — Shopify and WooCommerce product catalogue.
 *
 * PURE DATA: the async lifecycle, the error digestion and the generic
 * start path are inherited from the apify provider; the actor id is baked
 * into the start path (owner/name -> owner~name).
 *
 * Billing: the actor publishes the one-time `apify-actor-start` event and
 * the primary `product` event, charged once per active product row.
 * Rates are the Business-tier (GOLD) prices read from
 * `GET /v2/acts/AdmiralCapy~shop-products` pricingInfos on 2026-12-07.
 */
export default defineEndpoint({
    meta: {
        displayName: "Shop Products",
        summary: "Read the full product catalogue of Shopify and " +
            "WooCommerce shops.",
        description: "Reads a list of Shopify and WooCommerce shops and " +
            "returns one row per product: prices, stock, variants, " +
            "options, categories, tags, images, rating and review count. " +
            "With Track changes, a product that is gone since the last run " +
            "is returned as a free `removed` row.",
        docsUrl: "https://apify.com/admiralcapy/shop-products",
        categories: ["web-scraping"],
        notes: [
            "Only `active` products are charged; a `removed` product row " +
            "is free.",
            "With Only changed, a product that did not change is neither " +
            "returned nor charged.",
        ],
    },
    endpoint: "/admiralcapy/shop-products",
    request: {
        method: "POST",
        path: "/v2/acts/AdmiralCapy~shop-products/runs",
    },
    input: {
        schema: {
            body: zShopProductsBody.required({ stores: true }),
        },
    },
    output: { schema: zShopProductsOutput },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "base fee",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-07
                    consumes: { credit: "default", amount: 0.00005 },
                },
                product: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "products",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-07
                    consumes: { credit: "default", amount: 0.001 },
                },
            },
        },
        // The product count is known only after the run.
        estimate: () => ({ counts: { product: 0 } }),
        /** A `removed` product row is free; every other row is a product
         *  that bills. A row with no `status` still bills (vendor drift
         *  bills, never gives away a product). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const products = rows.filter((row) =>
                utils.json.optionalGet(row, "$.status") !== "removed"
            ).length;
            return { counts: { product: products } };
        },
    },
});
