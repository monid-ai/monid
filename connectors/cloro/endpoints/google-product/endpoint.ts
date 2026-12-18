import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zGoogleProductBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get Google Shopping Product",
        summary:
            "Get a Google Shopping product's store offers, specs and reviews from a product token.",
        description: "Open the Google product panel behind a shopping card " +
            "or an AI Mode product, and get it as structured JSON in " +
            "productResults: title, brand, rating, reviews, aboutTheProduct " +
            "(description, features), specifications, stores (the offers: " +
            "merchant, link, price, delivery), variants, images, videos, " +
            "userReviews, discussionsAndForums and relatedProducts, each " +
            "when Google shows it. Takes one productResultToken from " +
            "cloro#monitor/google (shoppingCards, or " +
            "aioverview.inlineProducts) or cloro#monitor/aimode " +
            "(inlineProducts, shoppingCards). Use it to compare prices and " +
            "to see which merchants sell a product.",
        docsUrl: "https://cloro.com/docs/api-reference/endpoint/google/product",
        categories: ["google-shopping"],
        notes: [
            "Billing: 3 credits per request (1 base + 2 sync surcharge). A " +
            "token can be used again while it is valid, and each request is " +
            "billed.",
            "In cloro#monitor/google a shopping card carries a token only " +
            "in a desktop search (device: desktop, the default), on the " +
            "first page, and not every card does.",
            "An expired token is a 410, an unknown one is a 404, and a " +
            "product Google returns nothing for is a 502. None is billed. " +
            "Run the search again for a new token.",
            "It took 3-5 seconds when measured.",
        ],
    },
    request: { method: "POST", path: "/monitor/google/product" },
    input: { schema: { body: zGoogleProductBody } },
    usage: {
        // one price and no add-on: a COMPOSITE needs two lines
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "base fee",
            description: "1 base credit + 2 sync surcharge; a response with " +
                "no product is free",
            consumes: { credit: "default", amount: 3 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** Counts nothing when the response holds no product. */
        evidence: ({ data, utils }) => {
            const products = utils.json.optionalGet(
                data.output,
                "$.result.productResults",
            );
            const found = Array.isArray(products) && products.length > 0;
            return { counts: { RESULT: found ? 1 : 0 } };
        },
        /** The receipt, claimed only when there is a product. */
        consolidate: ({ data, utils }) => {
            const products = utils.json.optionalGet(
                data.output,
                "$.result.productResults",
            );
            const creditsCharged = utils.json.optionalGet(
                data.lifecycle?.state ?? null,
                "$.data.creditsCharged",
            );
            return {
                credits: {
                    ...(Array.isArray(products) && products.length > 0 &&
                            typeof creditsCharged === "number"
                        ? { default: creditsCharged }
                        : {}),
                },
            };
        },
    },
});
