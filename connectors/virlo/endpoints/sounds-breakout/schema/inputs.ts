import { z } from "zod";
import { zLimit, zPage, zPlatform } from "../../../schema/common.ts";

/** GET /v1/sounds/breakout query, mirrored from the vendor OpenAPI. */
export const zSoundsBreakoutQuery = z.object({
    platform: zPlatform.optional().describe("Only sounds from this platform."),
    limit: zLimit.optional().describe(
        "Sounds per page, 1-100 (vendor default 20).",
    ),
    page: zPage.optional().describe(
        "Page number, 1-indexed (vendor default 1).",
    ),
    min_recent: z.number().int().min(1).optional().describe(
        "Fewest videos in the last 7 days for a sound to count (vendor " +
            "default 3).",
    ),
    min_baseline: z.number().int().min(1).optional().describe(
        "Fewest videos over the 4 weeks before that (days 8-35) (vendor " +
            "default 3), so a sound breaks out from a real, small base.",
    ),
    commerce_only: z.boolean().optional().describe(
        "Only TikTok commerce music (cleared for brand use).",
    ),
}).strict();
