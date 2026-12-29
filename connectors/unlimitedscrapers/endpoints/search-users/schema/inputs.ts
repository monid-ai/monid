import { z } from "zod";
import { zFields, zQuery, zRaw } from "../../../schema/common.ts";

/** GET /tiktok/search/users query params — the vendor mirror
 *  (https://api.unlimitedscrapers.com/openapi.json, v2, 2026-12-14). */
export const zSearchUsersQueryParams = z.object({
    query: zQuery,
    raw: zRaw.optional(),
    fields: zFields.optional(),
}).strict();
