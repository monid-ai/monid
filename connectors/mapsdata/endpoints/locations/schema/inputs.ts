import { z } from "zod";

export const zLocationsQuery = z.object({
    q: z.string().trim().min(2).max(100).describe(
        "Location name or prefix to resolve.",
    ),
    country: z.string().length(2).optional().describe(
        "Optional ISO 3166-1 alpha-2 country filter.",
    ),
});
