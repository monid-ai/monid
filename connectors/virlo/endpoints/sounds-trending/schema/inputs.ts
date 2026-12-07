import { z } from "zod";
import { zLimit, zPage, zPlatform } from "../../../schema/common.ts";

/** GET /v1/sounds/trending query, mirrored from the vendor OpenAPI. */
export const zSoundsTrendingQuery = z.object({
    platform: zPlatform.optional().describe("Only sounds from this platform."),
    sort: z.enum(["videos_7d", "videos_30d", "usage_count", "video_count"])
        .optional().describe(
            "videos_7d (vendor default) or videos_30d: most videos in that " +
                "window (rising now). usage_count or video_count: all-time " +
                "leaders.",
        ),
    commerce_only: z.boolean().optional().describe(
        "Only TikTok commerce music (cleared for brand use).",
    ),
    limit: zLimit.optional().describe(
        "Sounds per page, 1-100 (vendor default 20).",
    ),
    page: zPage.optional().describe(
        "Page number, 1-indexed (vendor default 1).",
    ),
}).strict();
