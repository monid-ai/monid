import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zZaptollPropertyLookupQueryParams } from "./schema/inputs.ts";

/**
 * GET /v1/property/lookup — $0.050 per successful call.
 *
 * Flat per-call price. The settled amount comes from ZapToll's own
 * credits_charged receipt (provider consolidate), so a free try or an
 * uncharged call settles at what ZapToll actually charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "ZapToll Property Lookup",
        summary:
            "US address check: geocode, county and tract, FEMA flood zone, neighborhood figures.",
        description:
            "Checks a full US street address with the US Census Geocoder and returns the matched address, coordinates, state, county, census tract and block, the FEMA flood zone when available, and neighborhood figures for the census tract (median home value, rent, household income, population, vacancy). No parcel facts such as owner, beds or sale history. For only the flood zone use zaptoll#flood-zone; for wildfire risk use zaptoll#fire-zone.",
        docsUrl: "https://zaptoll.com/docs",
        categories: ["government-data"],
    },
    endpoint: "/property-lookup",
    request: { method: "GET", path: "/v1/property/lookup" },
    input: { schema: { queryParams: zZaptollPropertyLookupQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.05 },
        },
    },
});
