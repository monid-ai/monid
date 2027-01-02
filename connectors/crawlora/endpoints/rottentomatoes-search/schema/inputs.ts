import { z } from "zod";

/** GET /rottentomatoes/search query params: the vendor mirror
 *  (https://api.crawlora.net/swagger/doc.json, 2026-12-28). */
export const zRottentomatoesSearchQueryParams = z.object({
    query: z.string().min(1).describe("Title to look for. Example: inception"),
    limit: z.number().int().min(1).max(20).describe("Default 10.").optional(),
}).strict();
