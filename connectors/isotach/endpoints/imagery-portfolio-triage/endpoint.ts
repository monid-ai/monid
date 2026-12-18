import { defineEndpoint } from "@shared/core";
import { zImageryPortfolioTriageBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Triage Site Portfolio",
        summary:
            "Batch-screen up to 50 US sites and rank by physical change, permits, and hazards.",
        description:
            "Screen a portfolio of 1 to 50 US sites in one call from an `insurance`, `finance`, or `government` underwriting perspective. Ranks sites into inspect-first, monitor, and low-risk tiers by combining physical imagery change detection, construction permit linkage, and flood/wildfire hazard exposure.",
        docsUrl: "https://docs.isotach.ai/reference/imagery",
        categories: ["satellite-imagery", "property-data"],
    },
    request: { method: "POST", path: "/v1/imagery/portfolio/triage" },
    input: {
        schema: {
            body: zImageryPortfolioTriageBody,
        },
    },
    timeouts: { requestMs: 90000, runMs: 120000 },
});
