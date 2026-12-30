import { z } from "zod";
import { zThorMarket, zThorPlayer } from "../../../schema/common.ts";

/** `GET /v1/nba/players/{id}/hit-rates` path parameters. */
export const zThorHitRatesPathParams = z.object({ id: zThorPlayer });

/** `GET /v1/nba/players/{id}/hit-rates` query parameters. */
export const zThorHitRatesQueryParams = z.object({
    market: zThorMarket.optional(),
    window: z.enum(["last_5", "last_10", "last_20", "season"]).optional()
        .describe("One window; all four when omitted."),
});
