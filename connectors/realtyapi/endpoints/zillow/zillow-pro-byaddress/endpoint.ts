import { defineEndpoint } from "@shared/core";
import { zZillowProByAddressQueryParams } from "./schema/inputs.ts";

/** GET zillow.realtyapi.io/pro/byaddress — one Zillow home's full record
 *  from its street address. Usage is the provider's 0|1 RESULT. */
export default defineEndpoint({
    meta: {
        displayName: "Zillow Home by Address",
        summary: "Get one Zillow home's full record from its street address.",
        description: "Full Zillow record for one home, looked up by street " +
            "address: zpid, listing status, price, Zestimate and Rent " +
            "Zestimate, beds, baths, living area, lot, year built, facts " +
            "and features, description, photos, price history, tax " +
            "history, nearby schools, and the listing agent when listed. " +
            "The address is matched to the home's zpid first. The answer " +
            "is large (about 190 KB); for a few key facts use " +
            "realtyapi#zillow/byaddress, and with a zpid in hand use " +
            "realtyapi#zillow/pro/byzpid. Will not: search an area (use " +
            "realtyapi#zillow/search/byaddress).",
        docsUrl: "https://www.realtyapi.io/api/zillow/by-property-address",
        categories: ["real-estate"],
        notes: [
            "An address Zillow does not know answers `404: PageNotFound` " +
            "with an empty `propertyDetails`; it is not billed.",
        ],
    },
    endpoint: "/zillow/pro/byaddress",
    request: {
        method: "GET",
        path: "/pro/byaddress",
        baseUrl: "https://zillow.realtyapi.io",
    },
    input: { schema: { queryParams: zZillowProByAddressQueryParams } },
});
