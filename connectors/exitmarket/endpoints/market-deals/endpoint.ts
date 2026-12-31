import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zMarketDealsQuery } from "./schema/inputs.ts";

/** GET /market/deals (free). */
export default defineEndpoint({
    meta: {
        displayName: "Recent Acquisitions",
        summary: "Latest acquisitions disclosed in Korea, the US and Japan.",
        description:
            "List the latest acquisitions disclosed in Korean (DART), US (SEC EDGAR) and Japanese (EDINET) filings, newest first: buyer, target, GICS sub-industry, filing date, stake when disclosed, and deal value in USD when disclosed or computable from the filing, with the basis of the value (stated, proxy, computed, market). Filter by country.",
        categories: ["funding-data"],
    },
    request: { method: "GET", path: "/market/deals" },
    input: { schema: { queryParams: zMarketDealsQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
