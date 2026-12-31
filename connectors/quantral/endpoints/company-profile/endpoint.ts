import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTickerPathParams } from "../../schema/common.ts";

/** GET /companies/{ticker}/profile: company facts. */
export default defineEndpoint({
    meta: {
        displayName: "Quantral Company Profile",
        summary: "Company facts: sector, industry, market cap, returns.",
        description: "Returns a company's description, sector and " +
            "industry, headquarters, listings, market cap, shares " +
            "outstanding, dividend yield, and price returns over 1 week, " +
            "1 month, year to date and 1 year with the 52-week range. " +
            "Facts, no score: use Company Score for sentiment.",
        docsUrl: "https://app.quantral.com/docs/api",
        categories: ["equities"],
    },
    endpoint: "/companies/profile",
    request: { method: "GET", path: "/companies/{ticker}/profile" },
    input: { schema: { pathParams: zTickerPathParams } },
    usage: {
        /** $0.005 per call, Quantral's published price. */
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.005 },
        },
    },
});
