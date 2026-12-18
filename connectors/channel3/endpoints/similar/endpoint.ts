import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { OFFER_NOTES, zNoQuery } from "../../schema/common.ts";
import { zSimilarBody } from "./schema/inputs.ts";

/** POST /v1/similar — products similar to a seed product. */
export default defineEndpoint({
    meta: {
        displayName: "Find Similar Products",
        summary: "Find products similar to a given product, in the same " +
            "category, with offers.",
        description: "One page of products similar to a seed product, kept " +
            "in the seed's category. Returns products with title, brands, " +
            "images, category, retailer offers (buy URL, price, " +
            "availability), variants, structured attributes and a " +
            "next_page_token. Takes the same filters as product search " +
            "(brand, price, gender and more) plus locale and unit options. " +
            "The seed id comes from channel3#v1/search, " +
            "channel3#v1/image-search, channel3#v1/browse or " +
            "channel3#v1/lookup. Suited to alternatives, cheaper or premium " +
            "substitutes and more-like-this recommendations.",
        docsUrl: "https://channel3.ai/docs/api-reference/v1/similar-products",
        notes: [
            "An unknown `product_id` answers 404 and is not charged.",
            "One run fetches one page (vendor default 20 products, max 30). " +
            "For the next page, re-run with `page_token` set to the output's " +
            "`next_page_token`.",
            "One credit per page that holds products, not per product; a page " +
            "with no products is free.",
            ...OFFER_NOTES,
        ],
    },
    request: { method: "POST", path: "/v1/similar" },
    input: { schema: { body: zSimilarBody, queryParams: zNoQuery } },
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
