import { z } from "zod";

/**
 * POST /v1/fetch body — mirror of the OpenAPI `FetchRequest`
 * (https://docs.seltz.ai/api-reference/openapi.json, v1.10.0, read
 * 2026-12-24). Optionality only (D25); bounds live at the binding in
 * endpoint.ts.
 *
 * Not exposed: `api_key` (the credential is only ever injected as a
 * header), and `tier` and `formats`, which each accept a single value that
 * is already the vendor default.
 */
export const zSeltzFetchBody = z.object({
    urls: z.array(z.string()).describe(
        "The URLs to fetch: 1 to 20 absolute http or https URLs, no " +
            "duplicates.",
    ),
    max_age_seconds: z.number().int().describe(
        "How old a stored copy of a page may be, in seconds. Older or " +
            "missing copies are fetched live. 0 fetches every page live. " +
            "Unset accepts a stored copy of any age. Same price either way.",
    ).optional(),
    timeout_ms: z.number().int().describe(
        "Time budget for each URL, in milliseconds. A URL that exceeds it " +
            "comes back as an error and the others are unaffected. Vendor " +
            "default and maximum 75000.",
    ).optional(),
}).strict();
