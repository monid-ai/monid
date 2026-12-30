import { z } from "zod";
import { type RunInput, Unit, UsageModelKind } from "@shared/core";
import { zDate } from "./common.ts";

/**
 * The historical bars binding, shared by the six asset classes: one path
 * shape, one query, one price rule.
 */
export const zBarsPath = z.object({
    multiplier: z.enum(["1", "4", "5", "15"]).describe(
        "Size of the bar in `timespan` units, as a string.",
    ),
    timespan: z.enum(["minute", "hour", "day"]).describe(
        "Unit of the bar: minute, hour or day.",
    ),
    from: zDate.describe("First UTC date, YYYY-MM-DD."),
    to: zDate.describe("Last UTC date, YYYY-MM-DD, on or after `from`."),
}).strict();

/** The mirror. The gateway's own default for `limit` (500) selects the price,
 *  so each endpoint materializes it at its binding. */
export const zBarsQuery = z.object({
    limit: z.number().int().min(1).max(1000).describe(
        "Most bars to return. It sets the price: up to 100 bars 0.03 US " +
            "dollars, up to 500 bars 0.05, up to 1000 bars 0.10.",
    ).optional(),
    offset: z.number().int().min(0).max(100_000).describe(
        "Bars to skip. Pass the `next_offset` of the previous page.",
    ).optional(),
    sort: z.enum(["asc", "desc"]).describe(
        "Order by time: asc for oldest first, desc for newest first.",
    ).optional(),
}).strict();

/** A rule across two fields and a price rule: neither fits in a schema. */
export const BARS_NOTES = [
    "Allowed bar sizes: 1, 5 or 15 minute, 1 or 4 hour, 1 day. Any other " +
    "pair of multiplier and timespan answers 400, free of charge.",
    "The price follows `limit`, not the number of bars that come back. " +
    "Send limit 100 or less when 100 bars are enough.",
];

/**
 * The price is a step function of the requested page size: 0.03 up to 100
 * bars, 0.05 up to 500, 0.10 up to 1000. Written as a base fee plus one
 * surcharge line per step (0.02, then 0.05 more), each counted 0 or 1 from
 * the validated `limit`, so the hold and the bill are always the same number
 * as the 402 challenge.
 */
export const barsUsage = {
    model: {
        kind: UsageModelKind.COMPOSITE,
        components: {
            call: {
                kind: UsageModelKind.PER_CALL,
                consumes: { credit: "default", amount: 0.03 },
                label: "base fee",
                description: "base fee, for a limit of up to 100 bars",
            },
            limit_over_100: {
                kind: UsageModelKind.PER_UNIT,
                consumes: { credit: "default", amount: 0.02 },
                unit: Unit.PAGE,
                label: "limit over 100 bars",
                description: "added once when limit is above 100",
            },
            limit_over_500: {
                kind: UsageModelKind.PER_UNIT,
                consumes: { credit: "default", amount: 0.05 },
                unit: Unit.PAGE,
                label: "limit over 500 bars",
                description: "added once more when limit is above 500",
            },
        },
    },
    estimate: ({ data }: { data: { input: RunInput } }) => {
        const limit = Number(data.input.queryParams?.limit);
        return {
            counts: {
                limit_over_100: limit > 100 ? 1 : 0,
                limit_over_500: limit > 500 ? 1 : 0,
            },
        };
    },
    evidence: ({ data }: { data: { input: RunInput } }) => {
        const limit = Number(data.input.queryParams?.limit);
        return {
            counts: {
                limit_over_100: limit > 100 ? 1 : 0,
                limit_over_500: limit > 500 ? 1 : 0,
            },
        };
    },
} as const;
