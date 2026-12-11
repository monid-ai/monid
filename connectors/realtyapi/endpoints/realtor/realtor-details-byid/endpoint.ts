import { defineEndpoint } from "@shared/core";
import { zRealtorDetailsByIdQueryParams } from "./schema/inputs.ts";

/** GET realtor.realtyapi.io/details/byid — one Realtor.com home by id.
 *  Usage is the provider's 0|1 RESULT. */
export default defineEndpoint({
    meta: {
        displayName: "Realtor.com Home by id",
        summary: "Get one Realtor.com home's details by property id.",
        description: "One Realtor.com home's details by property id (from " +
            "a Realtor.com search result): status, price, beds, baths, " +
            "square feet, lot, year built, description, features, " +
            "photos, price history, tax history, schools, value " +
            "estimates, open houses, and the listing agent and office. " +
            "With only an address use " +
            "realtyapi#realtor/details/byaddress.",
        docsUrl: "https://www.realtyapi.io/api/realtor/detailsbyid",
        categories: ["real-estate"],
        notes: [
            "An unknown property id answers with a `404:` or `500:` " +
            "message and an empty `detail`; it is not billed.",
        ],
    },
    endpoint: "/realtor/details/byid",
    request: {
        method: "GET",
        path: "/details/byid",
        baseUrl: "https://realtor.realtyapi.io",
    },
    input: { schema: { queryParams: zRealtorDetailsByIdQueryParams } },
});
