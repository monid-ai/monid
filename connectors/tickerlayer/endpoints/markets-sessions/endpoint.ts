import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { marketSelector, zDate } from "../../schema/common.ts";

/** GET /v1/markets/sessions: 0.01 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Market Trading Sessions",
        summary: "Get the opening and closing times of a market on one date.",
        description: "The trading sessions of one market on one date: each " +
            "session's phase with its start and end in UTC, the market's " +
            "time zone, whether it opens that day, and the holiday if " +
            "there is one. For whether it is open at this moment use " +
            "tickerlayer#v1/markets/status.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["equities", "forex"],
        notes: [
            "Send `symbol`, `market` or `asset`. With none of them there " +
            "is no market to look up, and the call fails without a " +
            "charge.",
        ],
    },
    request: { method: "GET", path: "/v1/markets/sessions" },
    input: {
        schema: {
            queryParams: z.object({
                ...marketSelector,
                date: zDate.describe(
                    "Calendar date in the market's time zone, YYYY-MM-DD. Default today.",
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
