import { z } from "zod";
import { zThorNflMarket, zThorNflPlayer } from "../../../schema/common.ts";

/** `GET /v1/nfl/players/{id}/hit-rates` path parameters. */
export const zThorNflHitRatesPathParams = z.object({ id: zThorNflPlayer });

/** `GET /v1/nfl/players/{id}/hit-rates` query parameters. */
export const zThorNflHitRatesQueryParams = z.object({
    market: zThorNflMarket.optional(),
    window: z.enum(["last_5", "last_10", "season"]).optional().describe(
        "One window; all three when omitted.",
    ),
});
