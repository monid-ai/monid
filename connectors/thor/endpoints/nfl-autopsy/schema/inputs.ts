import { z } from "zod";
import { zThorNflMarket, zThorNflPlayer } from "../../../schema/common.ts";

/** `GET /v1/nfl/players/{id}/autopsy` path parameters. */
export const zThorNflAutopsyPathParams = z.object({ id: zThorNflPlayer });

/** `GET /v1/nfl/players/{id}/autopsy` query parameters. */
export const zThorNflAutopsyQueryParams = z.object({
    market: zThorNflMarket.optional().describe(
        "The prop market; receptions when omitted.",
    ),
    last: z.number().int().min(1).max(50).optional().describe(
        "How many of his most recent graded games; 10 when omitted.",
    ),
});
