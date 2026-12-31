import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zAcquirersRankQuery } from "./schema/inputs.ts";

/** GET /acquirers/rank ($0.2 per call). */
export default defineEndpoint({
    meta: {
        displayName: "Likely Acquirers",
        summary:
            "Ranked likely acquirers for a company in a GICS sub-industry.",
        description:
            "Rank likely acquirers for a company in a given GICS sub-industry and home country, from ten years of disclosed acquisitions weighted toward recent deals. Returns three groups: buyers that repeatedly acquire in the same industry, value-chain neighbours filling a gap, and foreign buyers of the same industry entering the market, each with deal count, last deal date, the buyer's own industry and a score. Private equity buyers are excluded by default.",
        categories: ["funding-data"],
    },
    request: { method: "GET", path: "/acquirers/rank" },
    input: { schema: { queryParams: zAcquirersRankQuery } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.2 },
        },
    },
});
