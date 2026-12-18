import { z } from "zod";
import {
    fieldsOf,
    zFresh,
    zPageUrl,
    zRender,
    zScreenshot,
} from "../../../schema/common.ts";

/** GET /svg query params — the vendor mirror
 *  (https://miromiro.app/api/docs/svgs, 2026-12-11). */
export const zSvgQueryParams = z.object({
    url: zPageUrl,
    fields: fieldsOf("svgs, count").optional(),
    render: zRender.optional(),
    fresh: zFresh.optional(),
    screenshot: zScreenshot.optional(),
}).strict();
