import { z } from "zod";

/** GET /justwatch/search query params: the vendor mirror
 *  (https://api.crawlora.net/swagger/doc.json, 2026-12-28). */
export const zJustwatchSearchQueryParams = z.object({
    query: z.string().min(1).describe("Title to look for. Example: inception"),
    country: z.string().describe("Two-letter country code. Example: US")
        .optional(),
    language: z.string().describe("Two-letter language code. Example: en")
        .optional(),
    limit: z.number().int().min(1).max(25).describe("Default 10, at most 25.")
        .optional(),
}).strict();
