import { z } from "zod";
import { zQuery, zRaw } from "../../../schema/common.ts";

/** GET /tiktok/search/users query params — the vendor mirror
 *  (https://unlimitedscrapers.com/llms.txt, 2026-11-28). */
export const zSearchUsersQueryParams = z.object({
    query: zQuery,
    raw: zRaw.optional(),
}).strict();
