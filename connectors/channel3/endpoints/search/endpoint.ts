import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import {
    IMAGE_URL_DESCRIPTION,
    OFFER_NOTES,
    zImageUrlValue,
    zNoQuery,
    zPageTokenValue,
} from "../../schema/common.ts";
import {
    PAGE_TOKEN_DESCRIPTION,
    QUERY_DESCRIPTION,
    zSearchBody,
    zSearchQueryValue,
} from "./schema/inputs.ts";

/** POST /v1/search — product search by text and/or image URL. */
export default defineEndpoint({
    meta: {
        displayName: "Find Products Across Retailers",
        summary: "Search products across retailers by text or image URL, " +
            "with offers and pagination.",
        description: "One page of products matching a text query, a public " +
            "product image URL, or both, with canonical product ids. Returns " +
            "products with title, description, brands, images, category, " +
            "gender, age, materials, key features, colors, retailer offers " +
            "(buy URL, price, availability, condition), variants, structured " +
            "attributes, ratings and a next_page_token. Supports default, " +
            "keyword and agentic search modes; brand, retailer, category, " +
            "price, sale, condition, availability, color, attribute, numeric " +
            "attribute and dimension filters; locale and unit options. For " +
            "image-only search with segmentation use channel3#v1/image-search. " +
            "Open one product with every offer through " +
            "channel3#v1/products/{product_id} (free). Suited to shopping " +
            "agents, product discovery, price comparison and catalog research.",
        docsUrl: "https://channel3.ai/docs/api-reference/v1/search",
        notes: [
            "Provide at least one of `query`, `image_url` or `page_token`; a " +
            "request with none is rejected before the wire.",
            "One run fetches one page (vendor default 20 products, max 30). " +
            "For the next page, re-run with `page_token` set to the output's " +
            "`next_page_token`, which is null on the last page.",
            "One credit per page that holds products, not per product; a page " +
            "with no products is free.",
            "Filter values: `filters.brand_ids` take brand ids from " +
            "channel3#v1/brands/search, `filters.category_ids` take category " +
            "slugs from channel3#v1/categories/search, `filters.website_ids` " +
            "take website ids from channel3#v1/websites/search or domains " +
            "such as nike.com, and `filters.attributes` / " +
            "`filters.numeric_attributes` take handles from " +
            "channel3#v1/categories/{slug}. All four lookups are free. " +
            "agentic mode resolves natural-language constraints itself.",
            ...OFFER_NOTES,
        ],
    },
    request: { method: "POST", path: "/v1/search" },
    input: {
        schema: {
            body: z.union([
                zSearchBody.extend({
                    query: zSearchQueryValue.describe(QUERY_DESCRIPTION),
                }),
                zSearchBody.extend({
                    image_url: zImageUrlValue.describe(IMAGE_URL_DESCRIPTION),
                }),
                zSearchBody.extend({
                    page_token: zPageTokenValue.describe(
                        PAGE_TOKEN_DESCRIPTION,
                    ),
                }),
            ]).describe(
                "Provide at least one of query, image_url or page_token.",
            ),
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
        /** One page per run: the hold is one credit, settled 0|1 below. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** 1 when the raw body carries a non-empty `products` array, else 0.
         *  The vendor's credit for an empty page is absorbed, not billed. */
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
        /** The provider's commission strip, repeated (this hook REPLACES the
         *  provider's), plus the vendor's required disclosure beside the
         *  buy links. Byte-identical across the six link endpoints. */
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
