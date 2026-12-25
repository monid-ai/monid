import { z } from "zod";

/**
 * POST /v1/fetch body — mirror of the OpenAPI `FetchRequest`
 * (https://docs.seltz.ai/api-reference/openapi.json, v1.10.0, read
 * 2026-12-24), with the vendor's own bounds and nullability.
 *
 * Not exposed: `api_key` (the credential is only ever injected as a
 * header), and `tier` and `formats`, which each accept a single value that
 * is already the vendor default.
 */
export const zSeltzFetchBody = z.object({
    urls: z.array(z.string()).min(1).max(20).describe(
        "The URLs to fetch: 1 to 20 absolute http or https URLs, no " +
            "duplicates.",
    ),
    max_age_seconds: z.number().int().min(0).nullable().describe(
        "How old a stored copy of a page may be, in seconds. Older or " +
            "missing copies are fetched live. 0 fetches every page live. " +
            "Unset accepts a stored copy of any age. Same price either way.",
    ).optional(),
    timeout_ms: z.number().int().min(0).nullable().describe(
        "Time budget for each URL, in milliseconds. A URL that exceeds it " +
            "comes back as an error and the others are unaffected. Vendor " +
            "default and maximum 75000: a larger value is served as 75000, " +
            "and one below 1000 as 1000.",
    ).optional(),
}).strict();
