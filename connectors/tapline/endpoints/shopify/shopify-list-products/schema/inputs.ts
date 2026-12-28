import { z } from "zod";

/** `GET /v1/shopify/products` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). */
export const zShopifyListProductsQueryParams = z.object({
    cursor: z.string().min(1).describe(
        "`pagination.next_cursor` from the previous page, sent with the same other inputs.",
    ).optional(),
    store: z.string().min(1).max(2048).describe(
        "The store's domain or any URL on it; a headless store answers on its `*.myshopify.com` domain.",
    ),
    collection: z.string().min(1).max(2048).describe(
        "Collection handle or collection page URL: list that collection only.",
    ).optional(),
    vendor: z.string().min(1).max(255).describe("Only this vendor's products.")
        .optional(),
    product_type: z.string().min(1).max(255).describe(
        "Only products of this type.",
    ).optional(),
    tag: z.string().min(1).max(255).describe("Only products with this tag.")
        .optional(),
    title: z.string().min(1).max(255).describe(
        "Only products whose title matches; `*` is a wildcard, as in `wool*`.",
    ).optional(),
    created_after: z.iso.date().describe(
        "Only products created after this date (YYYY-MM-DD).",
    ).optional(),
    min_price: z.number().min(0).describe(
        "Lowest variant price, in the store's currency.",
    ).optional(),
    max_price: z.number().min(0).describe(
        "Highest variant price, in the store's currency.",
    ).optional(),
    filters: z.string().describe(
        "JSON array of filters, each one `productFilters[].values[].input` object from an earlier answer.",
    ).optional(),
    sort: z.enum([
        "best_selling",
        "newest",
        "oldest",
        "price_asc",
        "price_desc",
        "title_asc",
        "title_desc",
        "updated",
        "vendor",
        "product_type",
        "collection_default",
        "manual",
    ]).describe(
        "Result order; default `best_selling`, or `collection_default` with `collection`.",
    ).optional(),
    limit: z.number().int().min(1).max(250).describe(
        "Results per page, up to 250.",
    ).optional(),
    country: z.string().regex(new RegExp("^[A-Za-z]{2}$")).describe(
        "Market country (ISO 3166-1 alpha-2) for prices and currency; default the store's primary market.",
    ).optional(),
    language: z.string().min(2).max(8).describe(
        "Language code for titles and descriptions, such as `DE` or `PT_BR`; default the store's primary language.",
    ).optional(),
}).strict();
