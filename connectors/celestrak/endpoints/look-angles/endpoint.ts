import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCelesTrakLookAnglesBody } from "../../schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get Satellite Look Angles",
        summary:
            "Calculate azimuth, elevation, compass bearing, slant range, and horizon visibility from an observer location.",
        description:
            "Computes topocentric look angles (azimuth, elevation, compass direction, slant range in km, and above-horizon flag) for a satellite from any ground observer latitude, longitude, and elevation.",
        categories: ["satellite-tracking"],
    },
    request: { method: "POST", path: "/api/v1/satellites/look-angles" },
    input: { schema: { body: zCelesTrakLookAnglesBody } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
