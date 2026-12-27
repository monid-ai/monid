import { z } from "zod";

/** Leewou `GET /v1/dictionaries/brands` query (operation `listBrands`,
 *  https://api.leewou.com/v1/openapi.json, 2026-12-09). */
export const zBrandsQueryParams = z.strictObject({
    platform: z.literal("instagram").describe("Instagram only (the default).")
        .optional(),
    query: z.string().min(1).max(100).describe(
        'Part of a brand name, e.g. "nik".',
    ),
    limit: z.number().int().min(1).max(50).describe(
        "Results to return, 1–50. Default: 10.",
    ).optional(),
});
