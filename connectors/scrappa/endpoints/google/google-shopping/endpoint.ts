import { defineEndpoint } from "@shared/core";
import { zGoogleShoppingQueryParams } from "./schema/inputs.ts";

/** GET /google/shopping — Google Shopping Search. */
export default defineEndpoint({
    meta: {
        displayName: "Google Shopping Search",
        summary:
            "Search Google Shopping for products and get title, price, store, rating and product ids.",
        description:
            "Search Google Shopping and get the product listings as JSON: position, title, merchant, price as shown and as a number, rating and review count, product_id and product_token, link and thumbnail, and whether a listing is sponsored. Localize by country, language and location, pick the device layout, filter to small businesses and paginate with start. Suited to price monitoring, competitor assortments and shopping agents. For the offers of one product use the product_token with the vendor's product endpoints; for European price comparison sites see scrappa#geizhals/search and scrappa#idealo/search.",
        docsUrl: "https://scrappa.co/docs/google-shopping-api/google_shopping",
        categories: ["google-shopping", "product-search"],
        notes: [
            "`start` is the result offset for the next page (use `pagination.next_start` from the output).",
            "Do not combine `location` with `uule`, or `small_business` with `shoprs`. The vendor refuses these combinations with a 4xx.",
        ],
    },
    request: { method: "GET", path: "/google/shopping" },
    input: {
        schema: {
            queryParams: zGoogleShoppingQueryParams,
        },
    },
});
