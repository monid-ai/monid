import { z } from "zod";

export const zLocationsQuery = z.object({
    parent: z.number().int().positive().describe("Parent location ID.")
        .optional(),
    country: z.string().regex(/^[A-Z]{2}$/).describe(
        "ISO alpha-2 country filter.",
    ).optional(),
    q: z.string().trim().max(100).describe(
        "Location text. Supply country or parent when searching by name.",
    ).optional(),
    offset: z.number().int().min(0).optional(),
    limit: z.number().int().min(1).max(100).optional(),
});
