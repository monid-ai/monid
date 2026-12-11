import { z } from "zod";
import {
    fieldsOf,
    zFresh,
    zPageUrl,
    zRender,
    zScreenshot,
} from "../../../schema/common.ts";

/** GET /lottie query params — the vendor mirror
 *  (https://miromiro.app/api/docs/lottie, 2026-12-11). */
export const zLottieQueryParams = z.object({
    url: zPageUrl,
    fields: fieldsOf("lotties, count, note").optional(),
    render: zRender.optional(),
    fresh: zFresh.optional(),
    screenshot: zScreenshot.optional(),
}).strict();
