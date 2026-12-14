import { z } from "zod";

/**
 * AdmiralCapy/shop-products — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-07 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zShopProductsOutputItem = z.object({
    "storeDomain": z.string().describe(
        "The shop's host, lower case, without www.",
    ).optional(),
    "storeInput": z.string().describe("The line as typed in the input.")
        .optional(),
    "platform": z.enum(["shopify", "woocommerce"]).optional(),
    "status": z.enum(["active", "removed"]).describe(
        "Active products are live; removed products are gone since the last run.",
    ).optional(),
    "change": z.any().describe(
        "What changed since the last run with the same state key. Null when tracking is off.",
    ).optional(),
    "productId": z.string().optional(),
    "productUrl": z.any().optional(),
    "handle": z.any().optional(),
    "title": z.string().optional(),
    "sku": z.any().optional(),
    "productType": z.any().optional(),
    "vendor": z.any().optional(),
    "categories": z.array(z.string()).optional(),
    "tags": z.array(z.string()).optional(),
    "price": z.any().describe("The lowest current price in major units.")
        .optional(),
    "priceMax": z.any().optional(),
    "regularPrice": z.any().optional(),
    "salePrice": z.any().optional(),
    "discountPercent": z.any().describe(
        "How much the current price is below the regular price, in percent, one decimal. 0 when not on sale; null when a price is missing or the regular price is not positive.",
    ).optional(),
    "currency": z.any().optional(),
    "onSale": z.boolean().optional(),
    "available": z.boolean().optional(),
    "variantCount": z.number().int().optional(),
    "variants": z.array(z.object({
        "variantId": z.string().optional(),
        "title": z.any().optional(),
        "sku": z.any().optional(),
        "price": z.any().optional(),
        "available": z.any().optional(),
        "grams": z.any().describe(
            "The variant's weight in grams (Shopify only; null for WooCommerce).",
        ).optional(),
        "requiresShipping": z.any().describe(
            "Whether the variant needs shipping (Shopify only; null for WooCommerce).",
        ).optional(),
    })).optional(),
    "options": z.array(z.object({
        "name": z.string().optional(),
        "values": z.array(z.string()).optional(),
    })).describe(
        "The product's option names and their values, such as Size and Colour.",
    ).optional(),
    "images": z.array(z.string()).optional(),
    "rating": z.any().optional(),
    "reviewCount": z.any().optional(),
    "shortDescription": z.any().optional(),
    "descriptionText": z.any().optional(),
    "createdAt": z.any().optional(),
    "updatedAt": z.any().optional(),
    "publishedAt": z.any().optional(),
    "firstSeenAt": z.any().optional(),
    "previousPrice": z.any().optional(),
    "priceChange": z.any().optional(),
    "priceChangePercent": z.any().optional(),
    "removedAt": z.any().optional(),
    "scrapedAt": z.string().describe("When the shop was read, ISO 8601 UTC.")
        .optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zShopProductsOutput = z.array(
    zShopProductsOutputItem.or(z.record(z.string(), z.unknown())),
);
