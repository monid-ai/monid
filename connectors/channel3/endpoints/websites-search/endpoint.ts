import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zWebsiteSearchQuery } from "./schema/inputs.ts";

/** GET /v1/websites/search — retailers by name or domain. */
export default defineEndpoint({
    meta: {
        displayName: "Search Retailers",
        summary: "Find retailers by name or domain, optionally within " +
            "categories, to filter product search.",
        description: "Retailer websites matching a name or domain, " +
            "optionally limited to those selling given categories. Returns " +
            "each retailer's website id, name, URL, logo URL, description " +
            "and countries. Free. The id is what channel3#v1/search, " +
            "channel3#v1/browse and channel3#v1/products/{product_id} take " +
            "in `website_ids`; channel3#v1/browse lists what a retailer " +
            "sells.",
        docsUrl: "https://channel3.ai/docs/api-reference/v1/search-websites",
        notes: [
            "Free. Pass the query in queryParams, e.g. " +
            '{"query": "Nordstrom"}, and use the returned `websites[].id` in ' +
            "a product search's `filters.website_ids`; a domain such as " +
            "nike.com also works there.",
        ],
    },
    request: { method: "GET", path: "/v1/websites/search" },
    input: { schema: { queryParams: zWebsiteSearchQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
