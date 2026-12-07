import { z } from "zod";
import {
    zHookCategory,
    zLimit,
    zPage,
    zPlatform,
    zVisualHookType,
} from "../../../schema/common.ts";

/** GET /v1/hooks/trending query, mirrored from the vendor OpenAPI. */
export const zHooksTrendingQuery = z.object({
    limit: zLimit.optional().describe(
        "Hooks per page, 1-100 (vendor default 20).",
    ),
    page: zPage.optional().describe(
        "Page number, 1-indexed (vendor default 1). Top 1,000 results.",
    ),
    content_type: z.enum(["video", "slideshow", "all"]).optional().describe(
        "Hooks from videos (vendor default), slideshows, or both.",
    ),
    platform: zPlatform.optional().describe("Only hooks from this platform."),
    category: zHookCategory.optional().describe(
        "Content category of the source video.",
    ),
    hook_type: z.string().min(1).optional().describe(
        "Only hooks of this spoken or text hook type (e.g. " +
            "`tutorial_promise`). An unknown value is a vendor 400 that " +
            "lists the current ones.",
    ),
    visual_hook_type: zVisualHookType.optional().describe(
        "Only hooks whose first frame is of this type.",
    ),
    language: z.string().length(2).optional().describe(
        "ISO language code of the hook text (en, es, pt).",
    ),
    min_views: z.number().int().min(0).optional().describe(
        "Only hooks from videos with at least this many views.",
    ),
    days: z.union([z.literal(7), z.literal(14), z.literal(30)]).optional()
        .describe("Publish-date window in days: 7 (vendor default), 14, 30."),
    sort: z.enum(["weighted_score", "views"]).optional().describe(
        "weighted_score (Virality Score, the vendor default, comparable " +
            "across creator sizes and platforms) or views.",
    ),
}).strict();
