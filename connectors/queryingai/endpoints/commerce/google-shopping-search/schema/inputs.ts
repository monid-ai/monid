import { z } from "zod";

/** querying.ai POST /v1/commerce/google-shopping/search request body mirror. */
export const zGoogleShoppingSearchBody = z.strictObject({
    query: z.string().min(1).max(500).describe(
        "Google Shopping US product search query (1–500 characters).",
    ),
    limit: z.number().int().min(1).max(40).optional().describe(
        "Maximum products to return (1–40; default 20). Flat 2 credits at any limit.",
    ),
    include: z.strictObject({
        rawResponse: z.boolean().optional().describe(
            "Include the raw upstream response payload.",
        ),
    }).optional().describe("Optional response fields."),
});
