import { defineEndpoint } from "@shared/core";
import { zRealtorSearchByLocationQueryParams } from "./schema/inputs.ts";

/** GET realtor.realtyapi.io/search/bylocation — Realtor.com search in a
 *  place. Usage is the provider's 0|1 RESULT. */
export default defineEndpoint({
    meta: {
        displayName: "Search Realtor.com by Location",
        summary: "Search Realtor.com listings for sale, for rent, or sold " +
            "in a city, ZIP, neighborhood, county or state.",
        description: "Realtor.com's own search for a place, with listing " +
            "status (combinable, e.g. on-market plus sold comps), price, " +
            "beds, baths, property type, and sort. Each result carries " +
            "property and listing ids, address, coordinates, price, " +
            "beds, baths, square feet, lot, status, list date, and " +
            "photo; `total` and `nextPage` drive paging. One call is one " +
            "page of up to resultCount homes (max 200). Read one home " +
            "with realtyapi#realtor/details/byid. For a radius around a " +
            "point use realtyapi#realtor/search/bycoordinates.",
        docsUrl: "https://www.realtyapi.io/api/realtor/searchbylocation",
        categories: ["real-estate"],
        notes: [
            "A place Realtor.com cannot match answers `500: GeoParser API " +
            "(Location not found or supported)` with no results; it is not " +
            "billed.",
        ],
    },
    endpoint: "/realtor/search/bylocation",
    request: {
        method: "GET",
        path: "/search/bylocation",
        baseUrl: "https://realtor.realtyapi.io",
    },
    input: {
        schema: {
            queryParams: zRealtorSearchByLocationQueryParams.extend({
                resultCount: zRealtorSearchByLocationQueryParams.shape
                    .resultCount.unwrap().min(1).max(200).optional(),
                page: zRealtorSearchByLocationQueryParams.shape.page
                    .unwrap().min(1).optional(),
            }),
        },
    },
});
