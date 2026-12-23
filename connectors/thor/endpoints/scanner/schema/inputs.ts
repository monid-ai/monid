import { z } from "zod";
import { zThorDate, zThorMarket } from "../../../schema/common.ts";

/** `GET /v1/nba/scanner` query parameters. */
export const zThorScannerQueryParams = z.object({
    date: zThorDate.optional().describe(
        "The slate date, YYYY-MM-DD; tonight when omitted.",
    ),
    market: zThorMarket,
    limit: z.number().int().min(1).max(500).optional().describe(
        "Only the N players with the highest last-10 average, without those " +
            "listed out; everyone when omitted.",
    ),
});
