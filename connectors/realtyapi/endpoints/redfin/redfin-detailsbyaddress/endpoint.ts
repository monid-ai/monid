import { defineEndpoint } from "@shared/core";
import { zRedfinDetailsByAddressQueryParams } from "./schema/inputs.ts";

/** GET redfin.realtyapi.io/detailsbyaddress — one Redfin home from its
 *  street address. Usage is the provider's 0|1 RESULT. */
export default defineEndpoint({
    meta: {
        displayName: "Redfin Home by Address",
        summary: "Get one Redfin home's details from its street address.",
        description: "One Redfin home's details from its street address: " +
            "listing facts, price, photos, property and sale history, " +
            "public records, schools, the Redfin Estimate, walk, transit " +
            "and bike scores, tour insights, and the listing agent. The " +
            "address is resolved to Redfin's ids first, so it is slower " +
            "than realtyapi#redfin/detailsbyid; the answer runs to 200 KB " +
            "or more.",
        docsUrl: "https://www.realtyapi.io/api/redfin/detailsbyaddress",
        categories: ["real-estate"],
        notes: [
            'An address Redfin does not know answers `status: "404"` ' +
            "with `Property address not found`; it is not billed.",
        ],
    },
    endpoint: "/redfin/detailsbyaddress",
    request: {
        method: "GET",
        path: "/detailsbyaddress",
        baseUrl: "https://redfin.realtyapi.io",
    },
    input: { schema: { queryParams: zRedfinDetailsByAddressQueryParams } },
});
