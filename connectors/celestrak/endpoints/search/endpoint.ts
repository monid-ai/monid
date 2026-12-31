import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCelesTrakSearchBody } from "../../schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Search Satellites",
        summary:
            "Search the CelesTrak GP orbital catalog by NORAD ID, name, COSPAR ID, or group.",
        description:
            "Query CelesTrak General Perturbations (GP / OMM) data by NORAD catalog number, satellite name, COSPAR international designator, or orbital group (stations, starlink, gps-ops, weather, visual, active).",
        categories: ["satellite-tracking"],
    },
    request: { method: "POST", path: "/api/v1/satellites/search" },
    input: { schema: { body: zCelesTrakSearchBody } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
