import { defineEndpoint } from "@shared/core";
import { zAmazonSearchQueryParams } from "./schema/inputs.ts";

/** GET /amazon/search — Amazon Product Search. */
export default defineEndpoint({
    meta: {
        displayName: "Amazon Product Search",
        summary:
            "Search Amazon US or Germany and get products with ASIN, price, rating, review count and Prime flag.",
        description:
            "Search Amazon and get the product listings as JSON: asin, title, URL, price with currency, rating, review count, image, Prime and sponsored flags, badges and brand, plus pagination. Choose the marketplace (US or DE), sort by relevance, price or rating, restrict by category and price range, and paginate with page. Suited to price tracking, assortment research and shopping agents. Use the ASIN with scrappa#amazon/product/{asin} for the full product page.",
        docsUrl: "https://scrappa.co/docs/amazon-api/amazon_search",
        categories: ["amazon", "product-search"],
        notes: [
            "`domain` is `US` or `DE`; the default is `US`. `sort` is one of relevance, price-asc, price-desc, rating, newest, bestseller and the vendor's rank keys (see the field's list).",
            "`max_price` must be at least `min_price` when both are set; the vendor refuses a lower one with a 4xx.",
            "A query with no matches answers 200 with `results: []` and is charged one credit.",
        ],
    },
    request: { method: "GET", path: "/amazon/search" },
    input: {
        schema: {
            queryParams: zAmazonSearchQueryParams,
        },
    },
});
