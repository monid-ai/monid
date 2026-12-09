import { z } from "zod";

/** GET /v1/stores query params. */
export const zListStoresQueryParams = z.object({
    ids: z.string().regex(/^\d{5,25}(,\d{5,25}){0,119}$/).describe(
        "Optional comma-separated seller ids to return only those stores " +
            "(up to 120; ids Elsinore does not track are left out). Omit " +
            "for every tracked store. Example: 7495173442985953451.",
    ).optional(),
}).strict();
