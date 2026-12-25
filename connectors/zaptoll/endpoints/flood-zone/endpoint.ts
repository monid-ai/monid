import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zZaptollFloodZoneQueryParams } from "./schema/inputs.ts";

/**
 * GET /v1/property/flood-zone — $0.010 per successful call.
 *
 * Flat per-call price. The settled amount comes from ZapToll's own
 * credits_charged receipt (provider consolidate), so a free try or an
 * uncharged call settles at what ZapToll actually charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "ZapToll Flood Zone",
        summary: "FEMA flood zone for a US address or coordinates.",
        description:
            "FEMA flood zone for a US location, from the FEMA National Flood Hazard Layer: the zone (for example X, AE, A), its subtype, whether it is a Special Flood Hazard Area, the base flood elevation when mapped, the FIRM panel, and a plain explanation of what the zone means for flood insurance. Send a full street address, or lat and lon. For wildfire risk use zaptoll#fire-zone; for a broader address check use zaptoll#property-lookup.",
        docsUrl: "https://zaptoll.com/docs",
        categories: ["government-data"],
    },
    endpoint: "/flood-zone",
    request: { method: "GET", path: "/v1/property/flood-zone" },
    input: { schema: { queryParams: zZaptollFloodZoneQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});
