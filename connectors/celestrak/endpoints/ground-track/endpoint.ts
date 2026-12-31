import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCelesTrakGroundTrackBody } from "../../schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get Satellite Ground Track",
        summary:
            "Generate a time-series satellite ground track (lat, lon, altitude, velocity) over a configurable window.",
        description:
            "Computes a sampled trajectory of geodetic coordinates and velocities over a requested duration and step interval for mapping or tracking a satellite's orbital path.",
        categories: ["satellite-tracking"],
    },
    request: { method: "POST", path: "/api/v1/satellites/ground-track" },
    input: { schema: { body: zCelesTrakGroundTrackBody } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
