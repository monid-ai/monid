import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zAcquirersHistoryQuery } from "./schema/inputs.ts";

/** GET /acquirers/history ($0.07 per call). */
export default defineEndpoint({
    meta: {
        displayName: "Acquisition History",
        summary: "Every acquisition one company has disclosed, up to 50.",
        description:
            "List every acquisition one company has disclosed in its filings, newest first, up to 50: target, GICS sub-industry, target country, deal value in USD with its basis, stake, filing source and filing id. Get the exact company name from Find Acquirer first.",
        categories: ["funding-data"],
    },
    request: { method: "GET", path: "/acquirers/history" },
    input: { schema: { queryParams: zAcquirersHistoryQuery } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.07 },
        },
    },
});
