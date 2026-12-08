import { defineEndpoint } from "@shared/core";
import { zGeizhalsProductQueryParams } from "./schema/inputs.ts";

/** GET /geizhals/product — Geizhals Product Details. */
export default defineEndpoint({
    meta: {
        displayName: "Geizhals Product Details",
        summary:
            "Get one Geizhals product with every shop offer, price, ratings, test reports and specifications.",
        description:
            "Get the full Geizhals record of a product by its id: name, manufacturer, category, GTIN, description, price summary, the individual shop offers (shop, price, availability), rating and test-report scores, videos and images. Optionally include merchant details and reviews and set how many offers to return. Suited to price comparison across shops and offer monitoring. Find the product id (`gzhid`) with scrappa#geizhals/search.",
        docsUrl: "https://scrappa.co/docs/geizhals-api/geizhals_product",
        categories: ["product-search"],
        notes: [
            "`product_id` is the `gzhid` from scrappa#geizhals/search. `offers` caps the number of shop offers returned.",
        ],
    },
    request: { method: "GET", path: "/geizhals/product" },
    input: {
        schema: {
            queryParams: zGeizhalsProductQueryParams,
        },
    },
});
