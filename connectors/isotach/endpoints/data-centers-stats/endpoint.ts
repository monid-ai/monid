import { defineEndpoint } from "@shared/core";
import { zDataCentersStatsBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "US Data Center Stats",
        summary:
            "Aggregate US data center counts and capacity by state, county, status, or operator.",
        description:
            "Roll up US data center facility counts and power capacity metrics grouped by state, county, status, facility kind, or operator, with optional geographic and attribute filters.",
        docsUrl: "https://docs.isotach.ai/reference/data-centers",
        categories: ["infrastructure", "geospatial"],
    },
    request: { method: "POST", path: "/v1/data-centers/stats" },
    input: {
        schema: {
            body: zDataCentersStatsBody,
        },
    },
});
