import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zIdealoSearchQueryParams } from "./schema/inputs.ts";

/** GET /idealo/search — idealo Product Search. */
export default defineEndpoint({
    meta: {
        displayName: "idealo Product Search",
        summary:
            "Search idealo.de price comparison for products with cheapest offer, price range, ratings and filters.",
        description:
            "Search idealo, the German price comparison site, and get the products as JSON: id, title, characteristics, URL and image, lowest price with currency, number of offers, rating, the cheapest offer, bargain and bestseller flags and sponsored marking, plus facets, price range, sort options and pagination. Sort by relevance or price, filter by facet values and item states (bargain, new, used) and by price range. Suited to German-market price monitoring and product research. For Austrian and other price comparison see scrappa#geizhals/search.",
        docsUrl: "https://scrappa.co/docs/idealo-api/idealo_search",
        categories: ["product-search"],
        notes: [
            "Pass `query`, `category_id` or both; a call with neither is refused before the wire. `category_id` alone browses that category. `price_max` must not be below `price_min` (the vendor answers 422).",
            "`filters[]` takes facet filter ids from the previous output's `facets`; `item_states[]` takes values such as `BARGAIN` or `EXCLUDE_USED`; both repeat the key.",
        ],
    },
    request: { method: "GET", path: "/idealo/search" },
    input: {
        schema: {
            queryParams: z.union([
                zIdealoSearchQueryParams.required({ query: true }),
                zIdealoSearchQueryParams.required({ category_id: true }),
            ]).describe("Provide at least one of query or category_id."),
        },
    },
});
