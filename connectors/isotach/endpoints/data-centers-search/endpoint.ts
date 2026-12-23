import { defineEndpoint } from "@shared/core";
import { zDataCentersSearchBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Search US Data Centers",
        summary:
            "Search US data center facilities by state, county, radius, or shape.",
        description:
            "Search US data center facilities (existing, under construction, and planned) by state, county FIPS, radius around a coordinate, bounding box, or GeoJSON polygon, filtered by operator, status, facility kind, and power capacity (MW). Use `isotach#v1/data-centers/stats` for regional counts and capacity rollups.",
        docsUrl: "https://docs.isotach.ai/reference/data-centers",
        categories: ["infrastructure", "geospatial"],
    },
    request: { method: "POST", path: "/v1/data-centers/search" },
    input: {
        schema: {
            body: zDataCentersSearchBody,
        },
    },
});
