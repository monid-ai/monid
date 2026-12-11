import { defineEndpoint } from "@shared/core";
import { zRealtorDetailsByAddressQueryParams } from "./schema/inputs.ts";

/** GET realtor.realtyapi.io/details/byaddress — one Realtor.com home by
 *  street address. Usage is the provider's 0|1 RESULT. */
export default defineEndpoint({
    meta: {
        displayName: "Realtor.com Home by Address",
        summary: "Get one Realtor.com home's details from its street " +
            "address.",
        description: "One Realtor.com home's details from its street " +
            "address: property id, status, price, beds, baths, square " +
            "feet, lot, year built, description, features, photos, price " +
            "history, tax history, schools, value estimates, open " +
            "houses, and the listing agent and office. The address is " +
            "matched to a property id first; with the id in hand " +
            "realtyapi#realtor/details/byid is faster.",
        docsUrl: "https://www.realtyapi.io/api/realtor/detailsbyaddress",
        categories: ["real-estate"],
        notes: [
            "An address Realtor.com does not know answers `404: address " +
            "not found on realtor.com`; it is not billed.",
        ],
    },
    endpoint: "/realtor/details/byaddress",
    request: {
        method: "GET",
        path: "/details/byaddress",
        baseUrl: "https://realtor.realtyapi.io",
    },
    input: { schema: { queryParams: zRealtorDetailsByAddressQueryParams } },
});
