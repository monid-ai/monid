import { z } from "zod";
import { zFields, zQuery, zRaw } from "../../../schema/common.ts";

/** GET /tiktok/search/suggestions query params — the vendor mirror
 *  (https://api.unlimitedscrapers.com/openapi.json, v2, 2026-12-14). */
export const zSearchSuggestionsQueryParams = z.object({
    query: zQuery,
    raw: zRaw.optional(),
    fields: zFields.optional(),
}).strict();
