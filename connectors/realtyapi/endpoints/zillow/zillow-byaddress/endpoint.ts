import { defineEndpoint } from "@shared/core";
import { zZillowByAddressQueryParams } from "./schema/inputs.ts";

/** GET zillow.realtyapi.io/byaddress — a Zillow home's key facts in under
 *  1 KB. Usage is the provider's 0|1 RESULT. */
export default defineEndpoint({
    meta: {
        displayName: "Zillow Home Key Facts",
        summary: "Get a Zillow home's key facts and zpid from its address.",
        description: "A Zillow home's key facts from its street address, " +
            "in under 1 KB: zpid, formatted address, price, Zestimate, " +
            "beds, baths, living area, year built, days on Zillow, and the " +
            "Zillow URL. The cheap way to turn an address into a zpid and " +
            "a value. For the full record (history, schools, photos) use " +
            "realtyapi#zillow/pro/byaddress.",
        docsUrl: "https://www.realtyapi.io/api/zillow/by-property-address-2",
        categories: ["real-estate"],
        notes: [
            "An address Zillow does not know answers `404: NotFound` with " +
            "null facts; it is not billed.",
        ],
    },
    endpoint: "/zillow/byaddress",
    request: {
        method: "GET",
        path: "/byaddress",
        baseUrl: "https://zillow.realtyapi.io",
    },
    input: { schema: { queryParams: zZillowByAddressQueryParams } },
});
