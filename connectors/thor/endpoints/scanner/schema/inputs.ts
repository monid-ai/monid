import { z } from "zod";
import { zThorDate, zThorMarket } from "../../../schema/common.ts";

/** `GET /v1/nba/scanner` query parameters. */
export const zThorScannerQueryParams = z.object({
    date: zThorDate.optional().describe(
        "The slate date, YYYY-MM-DD; tonight when omitted.",
    ),
    market: zThorMarket.optional().describe("One market; all when omitted."),
});
