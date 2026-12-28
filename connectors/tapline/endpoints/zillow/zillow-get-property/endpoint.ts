import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zZillowGetPropertyPathParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Zillow Get Property",
        summary: "Returns one home by `zpid`.",
        description: "Returns one home by `zpid`.",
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
