import { z } from "zod";

/** GET /v1/shows/lookup query params — the vendor mirror
 *  (https://bringnoise.com/openapi.json, lookupShows, 2026-12-18). */
export const zShowLookupQueryParams = z.object({
    q: z.string().min(1).describe(
        "Show name or part of it, e.g. 'acquired'.",
    ),
}).strict();
