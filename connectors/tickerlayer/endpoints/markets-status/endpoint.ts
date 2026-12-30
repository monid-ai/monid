import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { marketSelector, zTimestamp } from "../../schema/common.ts";

/** GET /v1/markets/status: 0.01 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Market Status",
        summary: "Check whether a market or symbol is open right now, or was " +
            "at a given time.",
        description: "Whether a market is open: `status` (open, closed, " +
            "pre_market, post_market, maintenance), `is_open`, `phase`, " +
            "the reason and the local time. Ask by symbol (US:KO, " +
            "EURUSD), by market (US, DE, FOREX) or by asset class; " +
            "without any of them it returns one overview of all regions. " +
            "For opening and closing times use " +
            "tickerlayer#v1/markets/sessions; for closed days ahead use " +
            "tickerlayer#v1/markets/holidays.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["equities", "forex"],
    },
    request: { method: "GET", path: "/v1/markets/status" },
    input: {
        schema: {
            queryParams: z.object({
                ...marketSelector,
                at: zTimestamp.describe(
                    "Check this moment instead of now: ISO 8601 with a " +
                        "time zone, e.g. 2027-01-04T15:00:00Z.",
                ).optional(),
                includeSessions: z.boolean().describe(
                    "Add the day's trading sessions to the answer.",
                ).optional(),
                includeHoliday: z.boolean().describe(
                    "Add the holiday, when the day is one.",
                ).optional(),
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});
