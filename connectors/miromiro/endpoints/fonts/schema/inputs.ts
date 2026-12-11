import { z } from "zod";
import {
    fieldsOf,
    zFresh,
    zPageUrl,
    zRender,
    zScreenshot,
} from "../../../schema/common.ts";

/** GET /fonts query params — the vendor mirror
 *  (https://miromiro.app/api/docs/fonts, 2026-12-11). */
export const zFontsQueryParams = z.object({
    url: zPageUrl,
    fields: fieldsOf("fonts, families, googleFontsLinks, count").optional(),
    render: zRender.optional(),
    fresh: zFresh.optional(),
    screenshot: zScreenshot.optional(),
}).strict();
