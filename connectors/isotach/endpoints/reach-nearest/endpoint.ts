import { defineEndpoint } from "@shared/core";
import { zReachNearestBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Find Nearest Infrastructure",
        summary:
            "Find the nearest substations, power plants, ports, airports, rail, or data centers.",
        description:
            "Locate the 1 to 25 nearest infrastructure facilities to a US origin address or `'lat,lon'` coordinate \u2014 including electric substations, power plants, seaports, airports, rail yards/terminals, intermodal facilities, and data centers \u2014 with optional attribute filters, search radius, and driving or straight-line distance.",
        docsUrl: "https://docs.isotach.ai/reference/reach",
        categories: ["infrastructure", "geospatial"],
    },
    request: { method: "POST", path: "/v1/reach/nearest" },
    input: {
        schema: {
            body: zReachNearestBody,
        },
    },
});
