import { z } from "zod";

/**
 * SOSfinder `GET /search` query params (api.sosfinder.com/search;
 * sosfinder.com/docs/entity-search). The vendor's debug-only `raw=true`
 * (the state's un-normalized output) is deliberately not exposed: it
 * returns a different shape per state, which defeats the point of the
 * endpoint for an agent.
 */
export const zSosfinderSearchQueryParams = z.object({
    state: z.string().min(1).describe(
        "US state to search, as a two-letter code or the full name. " +
            "Examples: 'WY', 'wyoming', 'New York', 'DC'. Every state and " +
            "DC is supported.",
    ),
    business_name: z.string().min(1).describe(
        "Business name to search for, or — when `by` names an id field — " +
            "the registry id to look up. Examples: 'Tesla', 'Acme LLC', " +
            "'L19000123456'.",
    ),
    by: z.string().min(1).describe(
        "What `business_name` holds. Omit (the default, 'name') for a " +
            "name search. Set it to the state's registry-id field to fetch " +
            "one record directly: 'entityId' (NY, CA, and most states), " +
            "'documentNumber' (FL), 'fileNumber' (DE), 'filingNumber' " +
            "(AR), 'controlNumber' (GA). An id lookup returns exactly one " +
            "record.",
    ).optional(),
}).strict();
