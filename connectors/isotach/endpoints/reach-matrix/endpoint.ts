import { defineEndpoint } from "@shared/core";
import { zReachMatrixBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Drive-Time Matrix",
        summary:
            "Compute drive time and distance between up to 500 US origins and 500 destinations.",
        description:
            "Calculate road drive times and distances between up to 500 origin locations and 500 destination locations in the United States. Accepts street addresses or `'lat,lon'` coordinate strings. Supports `driving` and `straightline` modes. Use `isotach#v1/reach/screen` to filter candidate sites within a drive-time threshold of anchors, or `isotach#v1/reach/nearest` to find the closest infrastructure.",
        docsUrl: "https://docs.isotach.ai/reference/reach",
        categories: ["geospatial", "maps"],
    },
    request: { method: "POST", path: "/v1/reach/matrix" },
    input: {
        schema: {
            body: zReachMatrixBody,
        },
    },
});
