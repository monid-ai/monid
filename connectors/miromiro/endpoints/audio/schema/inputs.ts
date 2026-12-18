import { z } from "zod";
import {
    fieldsOf,
    zFresh,
    zPageUrl,
    zRender,
    zScreenshot,
} from "../../../schema/common.ts";

/** GET /audio query params — the vendor mirror
 *  (https://miromiro.app/api/docs/audio, 2026-12-11). */
export const zAudioQueryParams = z.object({
    url: zPageUrl,
    fields: fieldsOf("audio, count, note").optional(),
    render: zRender.optional(),
    fresh: zFresh.optional(),
    screenshot: zScreenshot.optional(),
}).strict();
