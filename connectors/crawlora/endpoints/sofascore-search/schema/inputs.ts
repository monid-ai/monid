import { z } from "zod";

/** GET /sofascore/search query params: the vendor mirror
 *  (https://api.crawlora.net/swagger/doc.json, 2026-12-28). */
export const zSofascoreSearchQueryParams = z.object({
    q: z.string().min(1).describe("Name or keywords. Example: arsenal"),
}).strict();
