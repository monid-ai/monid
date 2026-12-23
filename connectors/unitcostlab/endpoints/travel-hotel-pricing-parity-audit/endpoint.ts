import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Hotel OTA Parity Audit",
        summary:
            "Google Hotels × Booking × Airbnb live nightly parity & hidden complaint audit — $0.35/call.",
        description:
            "Use when comparing live hotel/STR nightly rates across Google Hotels, Booking and Airbnb plus guest complaint risks. Requires destination_or_hotel, check_in and check_out (optional adults, google_maps_place_id). Fuses live Google Hotels, Booking, Airbnb and Google Maps reviews into cheapest channel, OTA spread % and complaint risk. $0.35/call ($0 on errors). Not for US residential real-estate STR vs LTR investment underwriting.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/travel-hotel-pricing-parity-audit.json",
        categories: ["hotels", "maps"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/travel-hotel-pricing-parity-audit",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.35 },
        },
    },
});
