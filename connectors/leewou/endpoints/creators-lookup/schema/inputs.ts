import { z } from "zod";
import { zPlatform } from "../../../schema/common.ts";

/** Leewou `GET /v1/creators/lookup` query (operation `lookupCreators`,
 *  https://api.leewou.com/v1/openapi.json, 2026-12-09). */
export const zLookupQueryParams = z.strictObject({
    platform: zPlatform,
    query: z.string().min(1).max(100).describe("Part of a handle or name."),
    limit: z.number().int().min(1).max(10).describe(
        "Results to return, 1–10. Default: 10.",
    ).optional(),
});
