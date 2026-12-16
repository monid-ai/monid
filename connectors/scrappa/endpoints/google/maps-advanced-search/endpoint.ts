import { defineEndpoint } from "@shared/core";
import { zMapsAdvancedSearchQueryParams } from "./schema/inputs.ts";

/** GET /maps/advanced-search — Google Maps Search Around a Location. */
export default defineEndpoint({
    meta: {
        displayName: "Google Maps Search Around a Location",
        summary:
            "Search Google Maps inside a map viewport given by latitude, longitude and zoom.",
        description:
            "Search Google Maps for a query with a map position given as latitude, longitude and zoom level, the way the map pans in the app; Google decides how strictly results follow that position. Returns the same place records as scrappa#maps/simple-search: name, business_id, place_id, rating, review_count, address, coordinates, website, phone numbers, subtypes, opening hours and sample photos. Use it for hyper-local questions such as every pharmacy around a point or competitors within a few blocks. Zoom controls the viewport size (higher is closer). Paginate with page and cap results with limit.",
        docsUrl: "https://scrappa.co/docs/google-maps-api/advanced_search",
        categories: ["maps"],
        notes: [
            "`query` and `zoom` are required. `lat` and `lon` set the map position Google searches from; results are not guaranteed to lie inside that area.",
            "`page` is 0-based. `fields` trims each item to a comma-separated list of fields.",
        ],
    },
    request: { method: "GET", path: "/maps/advanced-search" },
    input: {
        schema: {
            queryParams: zMapsAdvancedSearchQueryParams,
        },
    },
});
