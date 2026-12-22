import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "US Relocation Cost Index",
        summary:
            "Zillow × Homes.com × Census × AAA Gas × IQAir US relocation cost index — $0.50/call ($0 on errors).",
        description:
            "Use before moving to a US city or negotiating relocation to audit Zillow values, Homes.com rents, gas and AQI. Requires city_state and state_code (optional household_income_usd, property_type). Fuses Zillow values, Homes.com rents, Census income, AAA gas and IQAir into rent-burden % and a 0-100 score. $0.50/call ($0 on errors). Not for Airbnb investment underwriting, commercial leases, or non-US moves.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/us-neighborhood-relocation-cost-index.json",
        categories: ["maps", "government-data"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/us-neighborhood-relocation-cost-index",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.5 },
        },
    },
});
