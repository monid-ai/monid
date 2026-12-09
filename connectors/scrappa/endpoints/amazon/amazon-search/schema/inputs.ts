import { z } from "zod";

/** `GET /amazon/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zAmazonSearchQueryParams = z.object({
    query: z.string().min(1).max(500),
    domain: z.enum(["US", "DE"]).optional(),
    page: z.number().int().min(1).max(20).optional(),
    sort: z.enum([
        "relevance",
        "price-asc",
        "price-desc",
        "rating",
        "newest",
        "bestseller",
        "relevanceblender",
        "price-asc-rank",
        "price-desc-rank",
        "review-rank",
        "date-desc-rank",
        "exact-aware-popularity-rank",
    ]).optional(),
    category: z.string().min(1).max(100).optional(),
    min_price: z.number().min(0).optional(),
    max_price: z.number().min(0).optional(),
    language: z.string().regex(new RegExp("^[a-z]{2}_[A-Z]{2}$")).optional(),
    rh: z.string().regex(
        new RegExp(
            "^([a-z0-9_]+:[a-zA-Z0-9_\\-.:+/]+)(,[a-z0-9_]+:[a-zA-Z0-9_\\-.:+/]+)*$",
        ),
    ).describe(
        "Refinement filters as key:value pairs joined by commas, for example p_72:2661618011.",
    ).optional(),
    dc: z.boolean().optional(),
    node: z.number().int().min(1000000000).max(999999999999).describe(
        "Amazon browse node id, a number of 10 to 12 digits.",
    ).optional(),
}).strict();
