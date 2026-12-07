import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCategorySearchQuery } from "./schema/inputs.ts";

/** GET /v1/categories/search — categories by keyword or meaning. */
export default defineEndpoint({
    meta: {
        displayName: "Search Product Categories",
        summary: "Find product categories by keyword or meaning, to filter " +
            "product searches by slug.",
        description: "Product categories matching a keyword or a " +
            "semantically similar phrase. Returns each category's slug, " +
            "title and hierarchy path. Free. The slug is what " +
            "channel3#v1/search, channel3#v1/browse and the brand and " +
            "retailer lookups take in `category_ids`; " +
            "channel3#v1/categories/{slug} lists a category's filterable " +
            "attributes.",
        docsUrl: "https://channel3.ai/docs/api-reference/v1/search-categories",
        notes: [
            "Free. Pass the query in queryParams, e.g. " +
            '{"query": "running shoes"}, and use the returned ' +
            "`categories[].slug` in `filters.category_ids`.",
        ],
    },
    request: { method: "GET", path: "/v1/categories/search" },
    input: { schema: { queryParams: zCategorySearchQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
