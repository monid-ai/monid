import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zZillowPriceHistoryQueryParams } from "./schema/inputs.ts";

/** GET zillow.realtyapi.io/pricehistory — a Zillow home's price events.
 *  Usage is the provider's 0|1 RESULT (a null `priceHistory` is 0). */
export default defineEndpoint({
    meta: {
        displayName: "Zillow Price History",
        summary: "Get a Zillow home's price history by zpid, URL or " +
            "address.",
        description: "Every price event Zillow shows for one home: " +
            "listings, price changes, pending, sales, and rentals, each " +
            "with date, price, price per square foot, change rate, and " +
            "source. Send one of byzpid, byurl or byaddress; given " +
            "several, zpid wins over URL and URL over address. Much " +
            "smaller than the full record when only the history matters " +
            "(the full record, with tax history too, is " +
            "realtyapi#zillow/pro/byzpid).",
        docsUrl: "https://www.realtyapi.io/api/zillow/pricehistory",
        categories: ["real-estate"],
        notes: [
            "An unknown home answers `200: Success` with " +
            "`priceHistory: null`; it is not billed.",
        ],
    },
    endpoint: "/zillow/pricehistory",
    request: {
        method: "GET",
        path: "/pricehistory",
        baseUrl: "https://zillow.realtyapi.io",
    },
    input: {
        schema: {
            queryParams: z.union([
                zZillowPriceHistoryQueryParams.required({ byzpid: true }),
                zZillowPriceHistoryQueryParams.required({ byurl: true }),
                zZillowPriceHistoryQueryParams.required({ byaddress: true }),
            ]).describe("Provide at least one of byzpid, byurl, or byaddress."),
        },
    },
});
