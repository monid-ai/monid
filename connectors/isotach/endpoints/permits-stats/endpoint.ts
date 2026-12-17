import { defineEndpoint } from "@shared/core";
import { zPermitsStatsBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Construction Permit Stats",
        summary:
            "Aggregate US permit counts and declared construction value over time or by category.",
        description:
            "Compute permit counts, declared construction valuation totals, and housing-unit metrics grouped by period (year/quarter/month), county, authority, kind, or status. Ideal for market activity benchmarking and county construction trends. Call `isotach#v1/permits/vocabulary` (free) for valid `group_by` and filter codes.",
        docsUrl: "https://docs.isotach.ai/reference/permits",
        categories: ["property-data", "government-data"],
    },
    request: { method: "POST", path: "/v1/permits/stats" },
    input: {
        schema: {
            body: zPermitsStatsBody,
        },
    },
});
