import { z } from "zod";

/**
 * POST /api/v1/proxy/web-search body, from the published input schema
 * (https://agentsvc.io/api/v1/services/web-search). The vendor default
 * for count (10) is described, not applied.
 */
export const zWebSearchBody = z.strictObject({
    query: z.string().min(1).max(300).regex(/\S/).describe(
        "Search query, up to 300 characters. Long questions work: when no " +
            "page matches every word, the vendor searches again with the " +
            "key terms.",
    ),
    count: z.number().int().min(1).max(10).optional().describe(
        "Number of results, 1 to 10. Vendor default 10.",
    ),
});
