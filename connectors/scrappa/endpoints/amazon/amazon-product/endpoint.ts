import { defineEndpoint } from "@shared/core";
import {
    zAmazonProductPathParams,
    zAmazonProductQueryParams,
} from "./schema/inputs.ts";

/** GET /amazon/product/{asin} — Amazon Product Details. */
export default defineEndpoint({
    meta: {
        displayName: "Amazon Product Details",
        summary:
            "Get an Amazon product page by ASIN: title, price, rating, images, bullet points, variants and availability.",
        description:
            "Get the full product record from Amazon by ASIN on the US or German marketplace: title, brand, price and currency, rating, feature bullets, description, images, specifications, categories, availability and the Prime flag, with the marketplace, currency and fetch time in the meta. Suited to price monitoring and catalog enrichment. Find ASINs with scrappa#amazon/search.",
        docsUrl: "https://scrappa.co/docs/amazon-api/amazon_product",
        categories: ["amazon", "product-search"],
        notes: [
            "`asin` goes in pathParams (a 10-character id such as `B0BQPNMXQV`); `domain` (`US` or `DE`) goes in queryParams.",
        ],
    },
    request: { method: "GET", path: "/amazon/product/{asin}" },
    input: {
        schema: {
            pathParams: zAmazonProductPathParams,
            queryParams: zAmazonProductQueryParams,
        },
    },
});
