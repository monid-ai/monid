import { z } from "zod";
import { zQuery, zRaw } from "../../../schema/common.ts";

/** GET /tiktok/search/suggestions query params — the vendor mirror
 *  (https://unlimitedscrapers.com/llms.txt, 2026-11-28). */
export const zSearchSuggestionsQueryParams = z.object({
    query: zQuery,
    raw: zRaw.optional(),
}).strict();
