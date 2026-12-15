import { z } from "zod";
import { browser, proxy, target } from "../../../schema/common.ts";

/** `request.get` with `screenshot` + `screenshotUpload` (docs.scrappey.com
 *  "Screenshot", 2026-12-15). Always a browser request; `cmd`, the two
 *  screenshot flags and `filter` are pinned by the endpoint. */
export const zScreenshotBody = z.object({
    ...target,
    screenshotWidth: z.number().int().min(1).describe(
        "Viewport width in pixels. Default 1280.",
    ).optional(),
    screenshotHeight: z.number().int().min(1).describe(
        "Viewport height in pixels. Default 1024. The capture is always " +
            "the full page.",
    ).optional(),
    ...proxy,
    ...browser,
}).strict();
