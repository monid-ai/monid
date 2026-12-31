import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zShopifyProductsScraperBody } from "./schema/inputs.ts";
import { zShopifyProductsScraperOutput } from "./schema/output.ts";

/**
 * brandofsacrifice/shopify-products-scraper — List Shopify Store Products.
 *
 * Pure data; async run lifecycle and single-metered evidence counting
 * inherit from the apify provider.
 */
export default defineEndpoint({
    meta: {
        displayName: "List Shopify Store Products",
        summary:
            "Extract product catalogs, variant price bands, SKUs, and live stock availability from public Shopify stores.",
        description:
            "Extracts structured product catalog records from any public Shopify storefront domain or URL. Returns product titles, handles, vendors, product types, tags, variant price bands, SKUs, and real-time stock availability, with optional in-stock and keyword filters.",
        docsUrl: "https://apify.com/brandofsacrifice/shopify-products-scraper",
        categories: ["shopify"],
        notes: [
            "Billing: one apify-actor-start event per run plus one result-item event per record returned.",
        ],
    },
    endpoint: "/brandofsacrifice/shopify-products-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/brandofsacrifice~shopify-products-scraper/runs",
    },
    input: {
        schema: {
            // Require maxProducts at the binding so the pre-run hold estimate is deducible (D25).
            body: zShopifyProductsScraperBody.required({
                maxProducts: true,
            }),
        },
    },
    output: { schema: zShopifyProductsScraperOutput },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start" (Business/GOLD tier)
                    consumes: { credit: "default", amount: 0.00005 },
                },
                result_item: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "products",
                    // vendor charge event: "result-item" (Business/GOLD tier)
                    consumes: { credit: "default", amount: 0.00105 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            return {
                counts: {
                    result_item: body.maxProducts,
                },
            };
        },
    },
});
