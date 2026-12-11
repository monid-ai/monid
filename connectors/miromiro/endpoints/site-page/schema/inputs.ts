import { z } from "zod";
import { zFramework, zPageUrl, zTheme } from "../../../schema/common.ts";

/** GET /site/page query params — the vendor mirror
 *  (https://miromiro.app/api/docs/site-page, 2026-12-11). */
export const zSitePageQueryParams = z.object({
    url: zPageUrl,
    framework: zFramework.optional(),
    theme: zTheme.optional(),
}).strict();
