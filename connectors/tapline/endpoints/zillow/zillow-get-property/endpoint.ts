import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zZillowGetPropertyPathParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Zillow Get Property",
        summary:
            "Get a Zillow home by zpid: price, Zestimate, beds, baths and photos.",
        description:
            "Get a Zillow home by its zpid: price, Zestimate, rent Zestimate, last sold price, beds, baths, living area, lot size, year built and photos.",
        docsUrl: "https://tapline.sh/docs/zillow",
        categories: ["real-estate"],
    },
    endpoint: "/zillow/properties/{zpid}",
    request: { method: "GET", path: "/v2/zillow/properties/{zpid}" },
    input: { schema: { pathParams: zZillowGetPropertyPathParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 3 },
        },
    },
});
