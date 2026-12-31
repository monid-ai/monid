import { defineEndpoint } from "@shared/core";
import { zRedfinDetailsByIdQueryParams } from "./schema/inputs.ts";

/** GET redfin.realtyapi.io/detailsbyid — one Redfin home by property and
 *  listing id. Usage is the provider's 0|1 RESULT. */
export default defineEndpoint({
    meta: {
        displayName: "Redfin Home by id",
        summary: "Get one Redfin home's details by property id and " +
            "listing id.",
        description: "One Redfin home's details by its property id and " +
            "listing id (both from a realtyapi#redfin/search/bycoordinates " +
            "result's `homeData`): listing facts, price, photos, property " +
            "and sale history, public records, schools, the Redfin " +
            "Estimate, walk, transit and bike scores, tour insights, " +
            "price drops, and the listing agent. The answer runs to 200 " +
            "KB or more. With only an address use " +
            "realtyapi#redfin/detailsbyaddress.",
        docsUrl: "https://www.realtyapi.io/api/redfin/detailsbyid",
        categories: ["real-estate"],
        notes: [
            "Unknown ids answer `status: success` with an empty " +
            "`details.aboveTheFold`; it is not billed.",
        ],
    },
    endpoint: "/redfin/detailsbyid",
    request: {
        method: "GET",
        path: "/detailsbyid",
        baseUrl: "https://redfin.realtyapi.io",
    },
    input: { schema: { queryParams: zRedfinDetailsByIdQueryParams } },
});
