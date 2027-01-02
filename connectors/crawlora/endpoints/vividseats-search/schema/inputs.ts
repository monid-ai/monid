import { z } from "zod";

/** GET /vividseats/search query params: the vendor mirror
 *  (https://api.crawlora.net/swagger/doc.json, 2026-12-28). */
export const zVividseatsSearchQueryParams = z.object({
    q: z.string().min(2).max(100).describe("Name or keywords. Example: lakers"),
}).strict();
