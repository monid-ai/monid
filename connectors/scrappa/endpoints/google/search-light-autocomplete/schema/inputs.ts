import { z } from "zod";

/** `GET /search-light/autocomplete` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zSearchLightAutocompleteQueryParams = z.object({
    query: z.string().min(1).max(100).describe("Search query prefix"),
    hl: z.string().min(2).max(2).describe("Language code (default: en)")
        .optional(),
    limit: z.number().int().min(1).max(10).describe(
        "Max suggestions (default: 10)",
    ).optional(),
}).strict();
