import { z } from "zod";
import { zThorMarket, zThorPlayer } from "../../../schema/common.ts";

/** `GET /v1/nba/players/{id}/autopsy` path parameters. */
export const zThorAutopsyPathParams = z.object({ id: zThorPlayer });

/** `GET /v1/nba/players/{id}/autopsy` query parameters. */
export const zThorAutopsyQueryParams = z.object({
    market: zThorMarket.optional().describe(
        "The prop market; points when omitted.",
    ),
    last: z.number().int().min(1).max(100).optional().describe(
        "How many of his most recent graded games; 10 when omitted.",
    ),
});
