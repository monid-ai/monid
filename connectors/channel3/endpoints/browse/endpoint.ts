import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import {
    BRAND_IDS_DESCRIPTION,
    CATEGORY_IDS_DESCRIPTION,
    OFFER_NOTES,
    WEBSITE_IDS_DESCRIPTION,
    zFilterList,
    zNoQuery,
    zSearchFilters,
} from "../../schema/common.ts";
import { zBrowseBody } from "./schema/inputs.ts";

const SCOPE_DESCRIPTION =
    "The brands, retailers or categories to browse: at least one of " +
    "brand_ids, category_ids or website_ids, non-empty.";

/** POST /v1/browse — products for a brand, retailer or category set. */
export default defineEndpoint({
    meta: {
        displayName: "Browse Products by Brand, Store or Category",
        summary: "Page through products for a set of brands, retailers or " +
            "categories, with offers.",
        description: "One page of products for a brand, retailer or category " +
            "filter, with no search query: a grid of what a brand makes, a " +
            "store sells or a category holds. Returns products with title, " +
            "brands, images, category, retailer offers (buy URL, price, " +
            "availability), variants, structured attributes and a " +
            "next_page_token. Takes the same filters as product search plus " +
            "locale and unit options. Brand ids, category slugs and website " +
            "ids come from channel3#v1/brands/search, " +
            "channel3#v1/categories/search and channel3#v1/websites/search " +
            "(free). Suited to catalog grids, brand and store pages and " +
            "category exploration.",
        docsUrl: "https://channel3.ai/docs/api-reference/v1/browse",
        notes: [
            "At least one of `filters.brand_ids`, `filters.category_ids` or " +
            "`filters.website_ids` must be a non-empty list; a request " +
            "without one is rejected before the wire.",
            "One run fetches one page (vendor default 20 products, max 30). " +
            "For the next page, re-run with `page_token` set to the output's " +
            "`next_page_token`; a browse stops after 5 pages, and " +
            "`next_page_token` is null on the last.",
            "One credit per page that holds products, not per product; a page " +
            "with no products is free.",
            ...OFFER_NOTES,
        ],
    },
    request: { method: "POST", path: "/v1/browse" },
    input: {
        schema: {
            body: z.union([
                zBrowseBody.extend({
                    filters: zSearchFilters.extend({
                        brand_ids: zFilterList.min(1).describe(
                            BRAND_IDS_DESCRIPTION,
                        ),
                    }).describe(SCOPE_DESCRIPTION),
                }),
                zBrowseBody.extend({
                    filters: zSearchFilters.extend({
                        category_ids: zFilterList.min(1).describe(
                            CATEGORY_IDS_DESCRIPTION,
                        ),
                    }).describe(SCOPE_DESCRIPTION),
                }),
                zBrowseBody.extend({
                    filters: zSearchFilters.extend({
                        website_ids: zFilterList.min(1).describe(
                            WEBSITE_IDS_DESCRIPTION,
                        ),
                    }).describe(SCOPE_DESCRIPTION),
                }),
            ]).describe(
                "Provide at least one of filters.brand_ids, " +
                    "filters.category_ids or filters.website_ids.",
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
