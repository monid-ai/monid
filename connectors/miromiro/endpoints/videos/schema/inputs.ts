import { z } from "zod";
import {
    fieldsOf,
    zFresh,
    zPageUrl,
    zRender,
    zScreenshot,
} from "../../../schema/common.ts";

/** GET /videos query params — the vendor mirror
 *  (https://miromiro.app/api/docs/videos, 2026-12-11). */
export const zVideosQueryParams = z.object({
    url: zPageUrl,
    fields: fieldsOf("videos, count, note").optional(),
    render: zRender.optional(),
    fresh: zFresh.optional(),
    screenshot: zScreenshot.optional(),
}).strict();
