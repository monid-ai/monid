import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Used Car Value & Recalls",
        summary:
            "CARFAX × Edmunds × NHTSA VIN valuation, history & safety recall audit — $0.40/call ($0 on errors).",
        description:
            "Use before buying or negotiating a used US vehicle by VIN to verify CARFAX fair value, accident history, Edmunds comps and open NHTSA recalls. Requires a 17-character vin (optional asking_price_usd and 5-digit zip). Fuses CARFAX valuation/history, Edmunds market comps and NHTSA federal recalls into dealer markup %, hazard flags and a target offer. $0.40/call ($0 on errors). Not for auto insurance quotes, financing approval, or non-US vehicle registrations.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/used-car-true-value-recall-audit.json",
        categories: ["government-data", "decision-models"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/used-car-true-value-recall-audit",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.4 },
        },
    },
});
