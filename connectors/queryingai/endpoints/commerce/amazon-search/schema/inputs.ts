import { z } from "zod";

const sharedFields = {
    limit: z.number().int().min(1).max(40).optional().describe(
        "Maximum products to return (1–40; default 20). Flat 1 credit at any limit.",
    ),
    sort: z.enum([
        "relevance",
        "price_asc",
        "price_desc",
        "rating",
        "newest",
        "best_selling",
    ]).optional().describe(
        "Sort order for search results (default relevance).",
    ),
    minPrice: z.number().min(0).optional().describe(
        "Minimum product price filter in USD.",
    ),
    maxPrice: z.number().min(0).optional().describe(
        "Maximum product price filter in USD.",
    ),
    page: z.number().int().min(1).max(7).optional().describe(
        "Results page number (1–7; default 1).",
    ),
    include: z.strictObject({
        html: z.boolean().optional().describe(
            "Include a signed URL to the captured HTML page. Free.",
        ),
        rawResponse: z.boolean().optional().describe(
            "Include the raw upstream response payload.",
        ),
    }).optional().describe("Optional response fields."),
};

/**
 * querying.ai POST /v1/commerce/amazon/search request body mirror.
 * Strict union enforces sending either `query` or an Amazon listing `url`,
 * never neither or both.
 */
export const zAmazonSearchBody = z.union([
    z.strictObject({
        query: z.string().min(1).max(500).describe(
            "Amazon US search query (1–500 characters).",
        ),
        ...sharedFields,
    }),
    z.strictObject({
        url: z.url().describe(
            "Amazon US search or category listing URL to read instead of query.",
        ),
        ...sharedFields,
    }),
]);
