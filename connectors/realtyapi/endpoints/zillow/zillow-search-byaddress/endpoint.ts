import { defineEndpoint } from "@shared/core";
import { zZillowSearchByAddressQueryParams } from "./schema/inputs.ts";

/** GET zillow.realtyapi.io/search/byaddress — Zillow search in a place.
 *  Usage is the provider's 0|1 RESULT (an empty `searchResults` is 0). */
export default defineEndpoint({
    meta: {
        displayName: "Search Zillow by Location",
        summary: "Search Zillow homes for sale, for rent, or sold in a " +
            "city, ZIP, neighborhood or address.",
        description: "Zillow's own search for a place (city, ZIP, " +
            "neighborhood or address, up to 5 separated by semicolons) " +
            "with Zillow's filters: listing status, price, beds, baths, " +
            "home type, living area, days on Zillow, sold window, " +
            "keywords, and sort. Each result carries zpid, address, " +
            "price, beds, baths, living area, Zestimate, listing status, " +
            "days on Zillow, coordinates, and photo; `resultsCount` and " +
            "`pagesInfo` give the totals. One call is one page of up to " +
            "200 homes; Zillow serves at most 5 pages (1,000 homes) a " +
            "search, so narrow the place or filters for more. Read one " +
            "home with realtyapi#zillow/pro/byzpid. For a radius around a " +
            "point use realtyapi#zillow/search/bycoordinates.",
        docsUrl: "https://www.realtyapi.io/api/zillow/searchbyaddress",
        categories: ["real-estate"],
        notes: [
            "A place Zillow cannot find answers with an empty " +
            "`searchResults`; it is not billed.",
        ],
    },
    endpoint: "/zillow/search/byaddress",
    request: {
        method: "GET",
        path: "/search/byaddress",
        baseUrl: "https://zillow.realtyapi.io",
    },
    input: {
        schema: {
            queryParams: zZillowSearchByAddressQueryParams.extend({
                page: zZillowSearchByAddressQueryParams.shape.page.unwrap()
                    .min(1).max(5).optional(),
            }),
        },
    },
});
