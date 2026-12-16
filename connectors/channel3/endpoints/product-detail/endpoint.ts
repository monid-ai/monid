import { defineEndpoint, UsageModelKind } from "@shared/core";
import { OFFER_NOTES } from "../../schema/common.ts";
import {
    zProductDetailPathParams,
    zProductDetailQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/products/{product_id} — one product with every offer. */
export default defineEndpoint({
    meta: {
        displayName: "Get Offers and Variants",
        summary: "Get one product by its id, with every retailer offer, " +
            "variant and attribute.",
        description: "Full record for a product id returned by search, " +
            "browse, similar or URL lookup. Returns the bare product: title, " +
            "description, brands, images, category, gender, age, materials, " +
            "key features, colors, retailer offers (buy URL, price, " +
            "availability, condition, dimensions), variants, structured " +
            "attributes and ratings. Supports retailer selection for the buy " +
            "URL, language, country, currency and length and weight units. " +
            "Free. Find alternatives with channel3#v1/similar. Suited to " +
            "refreshing offers and prices on a known product and building a " +
            "product page.",
        docsUrl: "https://channel3.ai/docs/api-reference/v1/product-detail",
        notes: [
            "Free. An unknown `product_id` answers 404.",
            "`product_id` goes in pathParams; options go in queryParams, e.g. " +
            '{"website_ids": ["nike.com"], "currency": "GBP"}.',
            ...OFFER_NOTES,
        ],
    },
    request: { method: "GET", path: "/v1/products/{product_id}" },
    input: {
        schema: {
            pathParams: zProductDetailPathParams,
            queryParams: zProductDetailQueryParams,
        },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    output: {
        /** The provider's commission strip, repeated, plus the disclosure
         *  (see channel3#v1/search). The product is free, but its output
         *  carries buy links all the same. */
        fromResponse: ({ data, utils }) => {
            const output = utils.json.omit(data.output, [
                "max_commission_rate",
                "best_commission_rate",
            ]);
            return typeof output === "object" && output !== null &&
                    !Array.isArray(output)
                ? {
                    ...output,
                    disclosure:
                        "We may earn a commission when you buy through links on this page.",
                }
                : output;
        },
    },
});
