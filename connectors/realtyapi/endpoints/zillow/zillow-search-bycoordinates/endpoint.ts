import { defineEndpoint } from "@shared/core";
import { zZillowSearchByCoordinatesQueryParams } from "./schema/inputs.ts";

/** GET zillow.realtyapi.io/search/bycoordinates — Zillow search around a
 *  point. Usage is the provider's 0|1 RESULT. */
export default defineEndpoint({
    meta: {
        displayName: "Search Zillow Around a Point",
        summary: "Search Zillow homes for sale, for rent, or sold within a " +
            "radius of a latitude and longitude.",
        description: "Zillow's search within a radius (miles) of a " +
            "latitude and longitude, with listing status, price, beds, " +
            "home type, and sort. Each result carries zpid, address, " +
            "price, beds, baths, living area, Zestimate, listing status, " +
            "days on Zillow, coordinates, and photo. One call is one page " +
            "of up to 200 homes; Zillow serves at most 5 pages a search. " +
            "For a named place use realtyapi#zillow/search/byaddress.",
        docsUrl: "https://www.realtyapi.io/api/zillow/searchbycoordinates",
        categories: ["real-estate"],
    },
    endpoint: "/zillow/search/bycoordinates",
    request: {
        method: "GET",
        path: "/search/bycoordinates",
        baseUrl: "https://zillow.realtyapi.io",
    },
    input: {
        schema: {
            queryParams: zZillowSearchByCoordinatesQueryParams.extend({
                page: zZillowSearchByCoordinatesQueryParams.shape.page
                    .unwrap().min(1).max(5).optional(),
            }),
        },
    },
});
