import { defineEndpoint } from "@shared/core";
import { zVintedSearchQueryParams } from "./schema/inputs.ts";

/** GET /vinted/search — Vinted Search. */
export default defineEndpoint({
    meta: {
        displayName: "Vinted Search",
        summary:
            "Search Vinted second-hand listings across European countries with price, brand, size, condition and seller.",
        description:
            "Search Vinted, the European second-hand fashion marketplace, and get the listings as JSON: title, price and total price with the buyer fee, brand, size and condition (in item_box), photos, favourite and view counts, seller, URL and the search tracking parameters. Choose the Vinted country site (FR, DE, ES, IT, NL, BE, AT, PL, CZ and more), sort by relevance, newest or price, filter by catalog, brand, color, size, material and condition ids and by price range, and paginate. Suited to resale price research, sourcing and trend tracking. Filter ids come from the vendor's filter and category endpoints.",
        docsUrl: "https://scrappa.co/docs/vinted-api/vinted_search",
        categories: ["product-search"],
        notes: [
            "Pass `q`. `country` is the two-letter Vinted site. `brand_ids`, `catalog_ids`, `color_ids`, `size_ids`, `material_ids` and `status_ids` take comma-separated Vinted ids.",
            "A search with no matches answers 200 with `items: []` and is charged one credit.",
            "`query` is an accepted vendor alias of `q` and is not mirrored here.",
        ],
    },
    request: { method: "GET", path: "/vinted/search" },
    input: {
        schema: {
            queryParams: zVintedSearchQueryParams,
        },
    },
});
