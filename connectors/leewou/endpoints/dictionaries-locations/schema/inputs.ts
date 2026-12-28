import { z } from "zod";
import { zPlatform } from "../../../schema/common.ts";

/** Leewou `GET /v1/dictionaries/locations` query (operation
 *  `listLocations`,
 *  https://api.leewou.com/v1/openapi.json, 2026-12-09). */
export const zLocationsQueryParams = z.strictObject({
    platform: zPlatform,
    query: z.string().min(1).max(100).describe('Place name, e.g. "Par".'),
    limit: z.number().int().min(1).max(50).describe(
        "Results to return, 1–50. Default: 10.",
    ).optional(),
});
