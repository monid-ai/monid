import { defineEndpoint } from "@shared/core";
import { zRealtorSearchByCoordinatesQueryParams } from "./schema/inputs.ts";

/** GET realtor.realtyapi.io/search/bycoordinates — Realtor.com search
 *  around a point. Usage is the provider's 0|1 RESULT. */
export default defineEndpoint({
    meta: {
        displayName: "Search Realtor.com Around a Point",
        summary: "Search Realtor.com listings for sale, for rent, or sold " +
            "within a radius of a latitude and longitude.",
        description: "Realtor.com search within a radius (miles) of a " +
            "latitude and longitude, with the same filters as the place " +
            "search: listing status, price, beds, baths, property type, " +
            "and sort. Each result carries property and listing ids, " +
            "address, coordinates, price, beds, baths, square feet, " +
            "status, list date, and photo; `nextPage` drives paging. For " +
            "a named place use realtyapi#realtor/search/bylocation.",
        docsUrl: "https://www.realtyapi.io/api/realtor/searchbycoordinates",
        categories: ["real-estate"],
    },
    endpoint: "/realtor/search/bycoordinates",
    request: {
        method: "GET",
        path: "/search/bycoordinates",
        baseUrl: "https://realtor.realtyapi.io",
    },
    input: {
        schema: {
            queryParams: zRealtorSearchByCoordinatesQueryParams.extend({
                resultCount: zRealtorSearchByCoordinatesQueryParams.shape
                    .resultCount.unwrap().min(1).max(200).optional(),
                page: zRealtorSearchByCoordinatesQueryParams.shape.page
                    .unwrap().min(1).optional(),
            }),
        },
    },
});
