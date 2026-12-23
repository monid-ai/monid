import { defineEndpoint } from "@shared/core";
import { zLookupBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Site Layer Lookup",
        summary:
            "Fetch any of 1,049 physical-world layers at a US address or coordinate.",
        description:
            "Query any combination of 1,049 geospatial, infrastructure, utility, hazard, terrain, climate, and demographic layers at a US street address or WGS84 coordinate (lat/lon). Covers power and electric grid, substations, gas, water and sewer, fiber broadband, roads and rail, elevation and soils, FEMA flood zones, wildfire/seismic/wind hazards, air quality, solar/wind resource, land cover, protected lands, and market demographics. Pass exact layer names, group names (e.g. 'flood', 'power', 'terrain'), or plain-English phrases in `layers`. Call `isotach#v1/layers` (free) first to browse exact layer slugs and groups, or `isotach#v1/parcels` for ownership, zoning, and valuation.",
        docsUrl: "https://docs.isotach.ai/reference/lookup",
        categories: ["geospatial", "infrastructure"],
    },
    request: { method: "POST", path: "/v1/lookup" },
    input: {
        schema: {
            body: zLookupBody,
        },
    },
});
