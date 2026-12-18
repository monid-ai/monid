import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBrandSearchQuery } from "./schema/inputs.ts";

/** GET /v1/brands/search — brands by name or keyword. */
export default defineEndpoint({
    meta: {
        displayName: "Search Brands",
        summary: "Find brands by name or keyword, optionally within " +
            "categories, to filter product searches.",
        description: "Brands matching a name or free-text query, ordered by " +
            "relevance, optionally limited to brands selling given " +
            "categories. Returns each brand's id, name, logo URL and " +
            "description. Free. The id is what channel3#v1/search, " +
            "channel3#v1/browse and channel3#v1/similar take in " +
            "`filters.brand_ids`; channel3#v1/browse lists every product of " +
            "a brand.",
        docsUrl: "https://channel3.ai/docs/api-reference/v1/search-brands",
        notes: [
            "Free. Pass the query in queryParams, e.g. " +
            '{"query": "Nike", "limit": 3}, and use the returned `brands[].id` ' +
            "in a product search's `filters.brand_ids`.",
        ],
    },
    request: { method: "GET", path: "/v1/brands/search" },
    input: { schema: { queryParams: zBrandSearchQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
