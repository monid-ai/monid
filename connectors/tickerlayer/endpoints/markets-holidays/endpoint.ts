import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { marketSelector, zDate } from "../../schema/common.ts";

/** GET /v1/markets/holidays: 0.02 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Market Holidays",
        summary:
            "List the holidays and early closes of a market for a year or " +
            "a date range.",
        description:
            "The holiday calendar of one market: each date with its name " +
            "and whether the market is closed or closes early. Ask for a " +
            "`year`, or for a range with `start` and `end`. For the " +
            "trading hours of one day use " +
            "tickerlayer#v1/markets/sessions.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["equities", "forex"],
        notes: [
            "Send `symbol`, `market` or `asset`. With none of them there " +
            "is no market to look up, and the call fails without a " +
            "charge.",
        ],
    },
    request: { method: "GET", path: "/v1/markets/holidays" },
    input: {
        schema: {
            queryParams: z.object({
                ...marketSelector,
                year: z.number().int().min(2000).max(2099).describe(
                    "Calendar year. Default the current year.",
                ).optional(),
                start: zDate.describe("First date of a range, YYYY-MM-DD.")
                    .optional(),
                end: zDate.describe("Last date of a range, YYYY-MM-DD.")
                    .optional(),
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.02 },
        },
    },
});
