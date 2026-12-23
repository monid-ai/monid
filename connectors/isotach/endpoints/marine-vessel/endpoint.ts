import { defineEndpoint } from "@shared/core";
import {
    zMarineVesselPathParams,
    zMarineVesselQueryParams,
} from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Screen Marine Vessel",
        summary:
            "Screen a vessel by IMO or MMSI number for sanctions and risk flags.",
        description:
            "Run maritime sanctions and risk screening for a single vessel identified by `vessel_id` (IMO number or MMSI, e.g. `IMO9234567`), optionally evaluated as of an `as_of` date.",
        docsUrl: "https://docs.isotach.ai/reference/marine",
        categories: ["maritime", "government-data"],
    },
    request: { method: "GET", path: "/v1/marine/vessel/{vessel_id}" },
    input: {
        schema: {
            pathParams: zMarineVesselPathParams,
            queryParams: zMarineVesselQueryParams,
        },
    },
});
