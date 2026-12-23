import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "US STR vs LTR Underwriter",
        summary:
            "Zillow × Airbnb × Booking cash-flow & break-even occupancy underwriting — $0.75/call ($0 on errors).",
        description:
            "Use when underwriting a US property purchase for Airbnb short-term rental versus long-term lease cash flow. Requires Zillow zpid (or Zillow listing URL) and location (city/state or ZIP). Fuses Zillow price, Zestimate, rent index, mortgage rates, Airbnb comps and Booking hotels into PITI, cash-on-cash yield and break-even occupancy. $0.75/call ($0 on errors). Not for non-US properties, HOA bylaws legal review, or generic mortgage theory.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/us-str-vs-ltr-property-underwrite.json",
        categories: ["hotels", "decision-models"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/us-str-vs-ltr-property-underwrite",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.75 },
        },
    },
});
