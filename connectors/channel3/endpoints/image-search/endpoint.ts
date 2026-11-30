import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import {
    IMAGE_URL_DESCRIPTION,
    OFFER_NOTES,
    zImageUrlValue,
    zNoQuery,
} from "../../schema/common.ts";
import { zImageSearchBody } from "./schema/inputs.ts";

/** POST /v1/image-search — products that visually match an image URL. */
export default defineEndpoint({
    meta: {
        displayName: "Find Products by Image",
        summary: "Find products across retailers that match an image URL, " +
            "with offers.",
        description: "One page of products that visually match a product " +
            "image at a public URL, with canonical product ids. Returns " +
            "products with title, brands, images, category, retailer offers " +
            "(buy URL, price, availability, condition), variants, structured " +
            "attributes, ratings and a next_page_token. Optional segmentation " +
            "crops the main product or a named object first. Takes the same " +
            "filters as product search plus locale and unit options. Image " +
            "only: for text, or text plus an image, use channel3#v1/search. " +
            "Open a match with every offer through " +
            "channel3#v1/products/{product_id} (free), or find more like it " +
            "with channel3#v1/similar. Suited to shop-this-look, visual " +
            "product matching and finding where an item is sold.",
        docsUrl: "https://channel3.ai/docs/api-reference/v1/image-search",
        notes: [
            "The vendor fetches the image itself, with a 5-second timeout. An " +
            "unreachable image URL answers 400 and a slow one 504; neither is " +
            "charged.",
            "One run fetches one page (vendor default 20 products, max 30). " +
            "For the next page, re-run with the same `image_url` and " +
            "`page_token` set to the output's `next_page_token`.",
            "One credit per page that holds products, not per product; a page " +
            "with no products is free.",
            ...OFFER_NOTES,
        ],
    },
    request: { method: "POST", path: "/v1/image-search" },
    input: {
        schema: {
            body: zImageSearchBody.extend({
                image_url: zImageUrlValue.describe(IMAGE_URL_DESCRIPTION),
            }),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "pages with products",
            description: "one per page that holds at least one product, " +
                "whatever the count; an empty page is free",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const products = utils.json.optionalGet(data.output, "$.products");
            return {
                counts: {
                    RESULT: Array.isArray(products) && products.length > 0
                        ? 1
                        : 0,
                },
            };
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
