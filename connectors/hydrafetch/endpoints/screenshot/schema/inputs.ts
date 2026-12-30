import { z } from "zod";
import { zMaxAge, zPageUrl, zTimeout } from "../../../schema/common.ts";

export const zScreenshotBody = z.object({
    url: zPageUrl.describe("The page to capture, http(s)."),
    fullPage: z.boolean().optional().describe(
        "Capture the whole scrollable page, not just the viewport.",
    ),
    viewport: z.enum(["desktop", "laptop", "tablet", "mobile"]).optional()
        .describe("Screen size; desktop (1920x1080) by default."),
    viewportWidth: z.number().int().min(320).max(3_840).optional()
        .describe("Exact viewport width in pixels; overrides viewport."),
    viewportHeight: z.number().int().min(240).max(2_160).optional()
        .describe("Exact viewport height in pixels; overrides viewport."),
    waitFor: z.number().int().min(0).max(30_000).optional().describe(
        "Extra milliseconds to let the page settle before capture.",
    ),
    timeout: zTimeout.optional(),
    maxAge: zMaxAge.optional(),
    dismissCookies: z.boolean().optional().describe(
        "Accept cookie banners before the capture. Default true.",
    ),
    dismissPopups: z.boolean().optional().describe(
        "Clear popups covering the page before the capture. Default true.",
    ),
}).strict();
