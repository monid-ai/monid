import { defineEndpoint } from "@shared/core";
import { zZillowAutocompleteQueryParams } from "./schema/inputs.ts";

/** GET zillow.realtyapi.io/autocomplete — Zillow's search-box suggestions.
 *  Usage is the provider's 0|1 RESULT (an empty `results` is 0). */
export default defineEndpoint({
    meta: {
        displayName: "Zillow Search Suggestions",
        summary: "Get Zillow's place and address suggestions for partial " +
            "text.",
        description: "Zillow's search-box suggestions for partial text: " +
            "matching cities, neighborhoods, ZIPs, and street addresses, " +
            "each with its result type, Zillow ids (zpid for an address, " +
            "region id for a place), city, state, and coordinates. Use it " +
            "to resolve a vague place or address before " +
            "realtyapi#zillow/search/byaddress or " +
            "realtyapi#zillow/pro/byzpid.",
        docsUrl: "https://www.realtyapi.io/api/zillow/autocomplete",
        categories: ["real-estate"],
    },
    endpoint: "/zillow/autocomplete",
    request: {
        method: "GET",
        path: "/autocomplete",
        baseUrl: "https://zillow.realtyapi.io",
    },
    input: { schema: { queryParams: zZillowAutocompleteQueryParams } },
});
