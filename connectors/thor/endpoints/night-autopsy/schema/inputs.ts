import { z } from "zod";
import { zThorDate, zThorMarket } from "../../../schema/common.ts";

/** `GET /v1/nba/autopsy` query parameters. */
export const zThorNightAutopsyQueryParams = z.object({
    date: zThorDate.optional().describe(
        "The game date, YYYY-MM-DD; the latest graded night when omitted.",
    ),
    market: zThorMarket.optional().describe(
        "The prop market; points when omitted.",
    ),
    reason: z.enum([
        "normal_minutes",
        "extra_minutes",
        "overtime",
        "short_minutes",
        "blowout",
        "foul_trouble",
        "left_early",
    ]).optional().describe("Only the results with this reason."),
    limit: z.number().int().min(1).max(500).optional().describe(
        "How many results; 200 when omitted.",
    ),
});
