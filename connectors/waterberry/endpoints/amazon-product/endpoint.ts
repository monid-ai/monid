import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zAmazonProductBody } from "./schema/inputs.ts";

/** POST /v1/amazon/product — Extract Amazon product details */
export default defineEndpoint({
    meta: {
        displayName: "Waterberry Amazon Product",
        summary:
            "Extract Amazon product price, stock, rating, Buy Box seller, delivery, and images for 1 credit.",
        description:
            "Reads structured Amazon product details from an ASIN or " +
            "product URL: current price, currency, stock availability, " +
            "rating, review count, Buy Box seller, delivery estimates, and " +
            "product images. Supports optional zip-code localized pricing.",
        docsUrl: "https://waterberry.prowisebr.com/docs#amazon",
        categories: ["amazon"],
        notes: [
            "1 credit per call ($0.00224 on Monid).",
        ],
    },
    request: { method: "POST", path: "/amazon/product" },
    input: { schema: { body: zAmazonProductBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "product lookup",
            description: "1 credit per Amazon product lookup",
        },
        estimate: () => ({ counts: { CREDIT: 1 } }),
    },
});
