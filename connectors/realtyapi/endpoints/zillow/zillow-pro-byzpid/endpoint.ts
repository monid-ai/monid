import { defineEndpoint } from "@shared/core";
import { zZillowProByZpidQueryParams } from "./schema/inputs.ts";

/** GET zillow.realtyapi.io/pro/byzpid — one Zillow home's full record by
 *  zpid. Usage is the provider's 0|1 RESULT. */
export default defineEndpoint({
    meta: {
        displayName: "Zillow Home by zpid",
        summary: "Get one Zillow home's full record by its zpid.",
        description: "Full Zillow record for one home by zpid (Zillow's " +
            "home id, from a search result or a Zillow URL): listing " +
            "status, price, Zestimate and Rent Zestimate, beds, baths, " +
            "living area, lot, year built, facts and features, " +
            "description, photos, price history, tax history, nearby " +
            "schools, and the listing agent when listed. About 110 KB. " +
            "Find zpids with realtyapi#zillow/search/byaddress or " +
            "realtyapi#zillow/autocomplete; with only an address use " +
            "realtyapi#zillow/pro/byaddress.",
        docsUrl: "https://www.realtyapi.io/api/zillow/by-zpid",
        categories: ["real-estate"],
        notes: [
            "An unknown zpid answers `200: Success` with every " +
            "`propertyDetails` field null; it is not billed.",
        ],
    },
    endpoint: "/zillow/pro/byzpid",
    request: {
        method: "GET",
        path: "/pro/byzpid",
        baseUrl: "https://zillow.realtyapi.io",
    },
    input: { schema: { queryParams: zZillowProByZpidQueryParams } },
});
