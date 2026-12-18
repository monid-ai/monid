import { defineEndpoint } from "@shared/core";
import { zMarineRouteBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Marine Route Risk Screen",
        summary:
            "Screen a shipping route for JWC listed areas, chokepoints, advisories, and incidents.",
        description:
            "Evaluate a multi-waypoint shipping route anywhere on Earth for Joint War Committee (JWC) listed-area crossings, maritime security advisories, strategic chokepoints, and historical security incidents within `incident_radius_nm` over `incident_lookback_years`. Supports timed voyages (`departure_time` + `speed_kn`) or untimed `as_of` dates.",
        docsUrl: "https://docs.isotach.ai/reference/marine",
        categories: ["maritime", "geospatial"],
    },
    request: { method: "POST", path: "/v1/marine/route" },
    input: {
        schema: {
            body: zMarineRouteBody,
        },
    },
});
