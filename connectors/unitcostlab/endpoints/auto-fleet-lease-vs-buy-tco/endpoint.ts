import { defineEndpoint, UsageModelKind } from "@shared/core";
import { body } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Auto Lease vs Buy TCO",
        summary:
            "CARFAX × Edmunds × Cars.com × AAA fuel/EV × NHTSA 36-month lease vs buy TCO — $0.40/call.",
        description:
            "Use when comparing 36-month US auto lease vs buy TCO including state gas or EV charging costs. Requires 17-char vin, US state_code and 5-digit zip (optional make, model, powertrain). Fuses CARFAX payment/value, Edmunds, Cars.com comps, AAA fuel/EV rates and NHTSA recalls into a 36m verdict. $0.40/call ($0 on errors). Not for auto insurance quotes, standalone accident title checks, or non-US vehicles.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/auto-fleet-lease-vs-buy-tco.json",
        categories: ["decision-models", "government-data"],
        notes: [
            "Requires 17-char vin, US state_code and 5-digit zip (optional make, model, powertrain).",
            "A required feed outage returns HTTP 503 with zero usage.",
            "The provider checks cross-field requirements before billing.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/auto-fleet-lease-vs-buy-tco",
    },
    input: { schema: { body } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "R46 report",
            consumes: { credit: "default", amount: 0.40 },
        },
    },
});
