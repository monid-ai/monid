import { defineEndpoint } from "@shared/core";
import { zMarinePortfolioBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Marine Portfolio Exposure",
        summary:
            "Measure a marine book's insured exposure to JWC war-risk listed areas.",
        description:
            "Aggregate insured hull/cargo exposure across a fleet of vessels and port calls/voyages against Joint War Committee (JWC) listed areas, returning area-days, value-at-risk breakdowns, and per-area totals in the requested `currency`.",
        docsUrl: "https://docs.isotach.ai/reference/marine",
        categories: ["maritime"],
    },
    request: { method: "POST", path: "/v1/marine/portfolio" },
    input: {
        schema: {
            body: zMarinePortfolioBody,
        },
    },
});
