import { z } from "zod";

/** Leewou `GET /v1/dictionaries/interests` query (operation
 *  `listInterests`,
 *  https://api.leewou.com/v1/openapi.json, 2026-12-09). */
export const zInterestsQueryParams = z.strictObject({
    platform: z.literal("instagram").describe("Instagram only (the default).")
        .optional(),
});
