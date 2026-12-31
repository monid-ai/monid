import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCelesTrakPositionBody } from "../../schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get Satellite Position",
        summary:
            "Compute real-time or timestamped satellite latitude, longitude, altitude, velocity, and footprint using SGP4.",
        description:
            "Fetches CelesTrak GP orbital elements (or accepts raw TLE lines) and propagates satellite position via SGP4/SDP4, returning geodetic lat/lon/altitude, speed, ECI state vectors, and horizon footprint radius.",
        categories: ["satellite-tracking"],
    },
    request: { method: "POST", path: "/api/v1/satellites/position" },
    input: { schema: { body: zCelesTrakPositionBody } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
