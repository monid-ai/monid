import { z } from "zod";

/** `POST /v1/session/{session_id}/screenshot` body (ScreenshotRequest on
 *  main). `tab_id` (only valid beside an attached client) is left out. */
export const zScreenshotBody = z.object({
    full_page: z.boolean().describe(
        "Capture the whole scrollable page instead of the viewport. " +
            "Default false.",
    ).optional(),
    format: z.enum(["jpeg", "png"]).describe(
        "Image format. 'jpeg' (default) is far smaller; 'png' is lossless.",
    ).optional(),
    quality: z.number().int().min(1).max(100).describe(
        "JPEG quality, 1 to 100. Default 70.",
    ).optional(),
    selector: z.string().min(1).max(2048).describe(
        "Clip the capture to one element (CSS selector). Best effort: an " +
            "element that cannot be captured answers 400 bad_selector; " +
            "fall back to the viewport.",
    ).optional(),
}).strict();
