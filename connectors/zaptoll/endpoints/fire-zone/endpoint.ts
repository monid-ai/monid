import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zZaptollFireZoneQueryParams } from "./schema/inputs.ts";

/**
 * GET /v1/property/fire-zone — $0.010 per successful call.
 *
 * Flat per-call price. The settled amount comes from ZapToll's own
 * credits_charged receipt (provider consolidate), so a free try or an
 * uncharged call settles at what ZapToll actually charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "ZapToll Fire Zone",
        summary:
            "Wildfire risk and California fire hazard zone for a US address.",
        description:
            "Wildfire risk for a US location: the FEMA National Risk Index wildfire rating and score for the census tract, plus the CAL FIRE fire hazard severity zone when the location is in California. Send a full street address, or lat and lon. Tract-level ratings, not a parcel inspection. For flood risk use zaptoll#flood-zone.",
        docsUrl: "https://zaptoll.com/docs",
        categories: ["government-data"],
    },
    endpoint: "/fire-zone",
    request: { method: "GET", path: "/v1/property/fire-zone" },
    input: { schema: { queryParams: zZaptollFireZoneQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});
