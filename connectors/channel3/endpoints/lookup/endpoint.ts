import { defineEndpoint, UsageModelKind } from "@shared/core";
import { OFFER_NOTES, zNoQuery } from "../../schema/common.ts";
import { zLookupBody } from "./schema/inputs.ts";

/** POST /v1/lookup — resolve a retailer product URL to a product. */
export default defineEndpoint({
    meta: {
        displayName: "Resolve Retailer Product URL",
        summary: "Resolve a retailer product-page URL to a canonical product " +
            "with offers and variants.",
        description: "Structured product data from a retailer product page. " +
            "Returns { product } with its canonical product id, title, " +
            "description, brands, images, category, materials, key features, " +
            "colors, retailer offers (buy URL, price, availability, " +
            "condition), variants, structured attributes and ratings. " +
            "Supports a live page fetch or catalog-only mode with a maximum " +
            "data age. Open the product again later through " +
            "channel3#v1/products/{product_id} (free), or find alternatives " +
            "with channel3#v1/similar. Suited to turning a shared product " +
            "link into structured data, price and availability checks and " +
            "cross-retailer comparison.",
        docsUrl: "https://channel3.ai/docs/api-reference/v1/lookup-product",
        notes: [
            "One credit per resolved URL. None of the failures is charged: a " +
            "URL the catalog cannot resolve answers 404, a page that is not a " +
            "product page 422, and a live fetch that times out 504.",
            "Every run is a fresh vendor call; no earlier run's output is " +
            "reused.",
            ...OFFER_NOTES,
        ],
    },
    request: { method: "POST", path: "/v1/lookup" },
    input: { schema: { body: zLookupBody, queryParams: zNoQuery } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
    output: {
        /** The provider's commission strip, repeated, plus the disclosure
         *  (see channel3#v1/search). */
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
