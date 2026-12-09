import { z } from "zod";

/** `GET /kununu/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zKununuSearchQueryParams = z.object({
    query: z.string().min(1).max(255).describe("Search query"),
    limit: z.number().int().min(1).max(100).describe("Max results (1-100)")
        .optional(),
    offset: z.number().int().min(0).describe(
        "Number of results to skip (for pagination)",
    ).optional(),
    "countries[]": z.array(z.enum(["de", "at", "ch"])).describe(
        "Country codes filter",
    ).optional(),
    industry: z.number().int().min(1).max(44).describe(
        "Kununu industry ID, an integer from 1 to 44.",
    ).optional(),
}).strict();
