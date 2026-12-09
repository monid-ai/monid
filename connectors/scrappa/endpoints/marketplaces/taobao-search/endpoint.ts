import { defineEndpoint } from "@shared/core";
import { zTaobaoSearchQueryParams } from "./schema/inputs.ts";

/** GET /taobao/search — Taobao Product Search. */
export default defineEndpoint({
    meta: {
        displayName: "Taobao Product Search",
        summary:
            "Search Taobao for products with price, shop and images, from the world, Singapore, Malaysia, Thailand, Japan or Canada site.",
        description:
            "Search the Taobao catalogue and get the product listings as JSON: item id, title, link, price in CNY, shop, images, free-shipping and Tmall flags and tags, with the total count and a has_more flag. Choose the Taobao site (world, sg, my, th, jp, ca), bound the price, and order the page by price ascending or descending. Suited to sourcing research and price checks on Chinese marketplaces, in the language of the chosen site. Chinese queries work best.",
        docsUrl: "https://scrappa.co/docs/taobao-api/taobao_search",
        categories: ["product-search"],
        notes: [
            "`site` is one of world, sg, my, th, jp, ca. `sort` is default, price_asc or price_desc.",
            "`max_price` must be at least `min_price` when both are set; the vendor refuses a lower one with a 4xx.",
            "The logged-out catalogue returns one page of about 20 items. `sort` orders only that page, not the whole catalogue, and `page` above 1 is not available. `seller` and `location` are always null.",
            "The upstream is sometimes briefly unavailable and answers 503 with `retryable: true`; that response is free, so retry it.",
        ],
    },
    request: { method: "GET", path: "/taobao/search" },
    input: {
        schema: {
            queryParams: zTaobaoSearchQueryParams,
        },
    },
});
