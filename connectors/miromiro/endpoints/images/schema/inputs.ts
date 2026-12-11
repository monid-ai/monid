import { z } from "zod";
import {
    fieldsOf,
    zFresh,
    zPageUrl,
    zRender,
    zScreenshot,
} from "../../../schema/common.ts";

/** GET /images query params — the vendor mirror
 *  (https://miromiro.app/api/docs/images, 2026-12-11). */
export const zImagesQueryParams = z.object({
    url: zPageUrl,
    fields: fieldsOf("images, count").optional(),
    render: zRender.optional(),
    fresh: zFresh.optional(),
    screenshot: zScreenshot.optional(),
}).strict();
