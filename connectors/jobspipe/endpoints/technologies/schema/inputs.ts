import { z } from "zod";

/** JobsPipe `GET /v1/technologies` query (the vendor's OpenAPI of
 *  2026-12-20). */
export const zJobsPipeTechnologiesQuery = z.strictObject({
    kind: z.string().optional().describe(
        'Comma-separated kinds, e.g. "product".',
    ),
    category: z.string().optional().describe(
        "Comma-separated category slugs.",
    ),
    country: z.string().optional().describe(
        "Comma-separated ISO country codes of the postings.",
    ),
    limit: z.number().int().min(1).max(200).optional().describe(
        "Technologies per page, 1 to 200. Default 50. The price does not " +
            "depend on it.",
    ),
    page: z.number().int().min(0).optional().describe(
        "Zero-based page. A page past the end answers an empty list, free.",
    ),
});
