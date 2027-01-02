import { z } from "zod";

/** `GET /pinterest/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zPinterestSearchQueryParams = z.object({
    query: z.string().min(1).max(200).describe(
        "Search query for Pinterest pins",
    ),
    limit: z.number().int().min(1).max(250).describe(
        "Number of results to request from Pinterest (max 250). Default: 250. Note: Pinterest may return a different number of results than requested.",
    ).optional(),
    bookmark: z.string().describe("Pagination token from a previous response.")
        .optional(),
}).strict();
