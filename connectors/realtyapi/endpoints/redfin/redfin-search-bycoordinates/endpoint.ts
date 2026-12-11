import { defineEndpoint } from "@shared/core";
import { zRedfinSearchByCoordinatesQueryParams } from "./schema/inputs.ts";

/** GET redfin.realtyapi.io/search/bycoordinates — Redfin search around a
 *  point. Usage is the provider's 0|1 RESULT. */
export default defineEndpoint({
    meta: {
        displayName: "Search Redfin Around a Point",
        summary: "Search Redfin listings for sale, for rent, or sold " +
            "around a latitude and longitude.",
        description: "Redfin's own search in the square that reaches " +
            "radius miles from a latitude and longitude to each side, with " +
            "listing status, price, beds, home type, sold window, and " +
            "sort. Each result carries Redfin's property and listing ids, " +
            "address, coordinates, price, beds, baths, square feet, days " +
            "on market, photo, and the listing URL; `nextPage` drives " +
            "paging. Read one home with realtyapi#redfin/detailsbyid.",
        docsUrl: "https://www.realtyapi.io/api/redfin/searchbycoordinates",
        categories: ["real-estate"],
    },
    endpoint: "/redfin/search/bycoordinates",
    request: {
        method: "GET",
        path: "/search/bycoordinates",
        baseUrl: "https://redfin.realtyapi.io",
    },
    input: {
        schema: {
            queryParams: zRedfinSearchByCoordinatesQueryParams.extend({
                resultCount: zRedfinSearchByCoordinatesQueryParams.shape
                    .resultCount.unwrap().min(1).max(1000).optional(),
                page: zRedfinSearchByCoordinatesQueryParams.shape.page
                    .unwrap().min(1).optional(),
            }),
        },
    },
});
