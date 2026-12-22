import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "CRE Retail Site Selection",
        summary:
            "Score US retail storefronts via Crexi comps, Census income & lease breakeven ($0.85/call).",
        description:
            "Use before signing a US commercial retail lease or buying a storefront to score Crexi comps and demographics. Requires city_state and state_code (optional annual_rent_usd, sqft). Fuses Crexi listings, Census income, Zillow wealth and IQAir into a 0-100 site score and breakeven target. $0.85/call ($0 on errors). Not for residential flips, zoning law, or non-US leases.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/cre-retail-site-selection-score.json",
        categories: ["maps", "government-data"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/cre-retail-site-selection-score",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.85 },
        },
    },
});
