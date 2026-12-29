import { z } from "zod";

/** Leewou `GET /v1/dictionaries/categories` query (operation
 *  `listCategories`,
 *  https://api.leewou.com/v1/openapi.json, 2026-12-09). */
export const zCategoriesQueryParams = z.strictObject({
    query: z.string().max(80).describe("Part of a category name.").optional(),
    limit: z.number().int().min(1).max(100).describe(
        "Results to return, 1–100. Default: 20.",
    ).optional(),
});
