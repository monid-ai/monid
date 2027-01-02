import { z } from "zod";

/** GET /api/url-to-markdown query params, mirrored from the live OpenAPI
 *  (https://api.aitrencher.xyz/openapi.json, read 2026-12-23).
 *  Optionality only; vendor defaults are applied at the binding. */
export const zTrencheraiUrlToMarkdownQueryParams = z.strictObject({
    url: z.url().regex(/^https?:\/\//).describe(
        "Public HTTP or HTTPS URL to fetch and convert. Example: https://example.com.",
    ),
    maxChars: z.number().int().min(500).max(50000).describe(
        "Maximum Markdown length in characters, from 500 to 50000. Defaults to 12000.",
    ).optional(),
    includeLinks: z.boolean().describe(
        "Keep hyperlinks as [text](url). Defaults to true.",
    ).optional(),
    includeMeta: z.boolean().describe(
        "Include title, description, and canonical metadata. Defaults to true.",
    ).optional(),
});
