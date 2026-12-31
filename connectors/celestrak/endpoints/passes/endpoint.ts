import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCelesTrakPassesBody } from "../../schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Predict Satellite Passes",
        summary:
            "Predict upcoming overhead passes (AOS, max elevation, LOS, azimuths, duration) for an observer.",
        description:
            "Propagates a satellite forward up to 168 hours and returns upcoming visible overhead passes refined to 1-second accuracy, including AOS/TCA/LOS timestamps, azimuths, compass bearings, duration, and minimum slant range.",
        categories: ["satellite-tracking"],
    },
    request: { method: "POST", path: "/api/v1/satellites/passes" },
    input: { schema: { body: zCelesTrakPassesBody } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
