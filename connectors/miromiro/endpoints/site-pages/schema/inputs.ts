import { z } from "zod";
import { zPageUrl } from "../../../schema/common.ts";

/** GET /site/pages query params — the vendor mirror
 *  (https://miromiro.app/api/docs/site-pages, 2026-12-11). */
export const zSitePagesQueryParams = z.object({
    url: zPageUrl,
}).strict();
