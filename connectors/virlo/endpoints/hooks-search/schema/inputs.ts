import { z } from "zod";
import { zLimit, zPage, zPlatform } from "../../../schema/common.ts";

/** GET /v1/hooks/search query, mirrored from the vendor OpenAPI. */
export const zHooksSearchQuery = z.object({
    q: z.string().min(3).optional().describe(
        "Phrase to find in hook texts (multilingual, case-insensitive, " +
            "whole words in order). Exact hook first, then hooks containing " +
            "the phrase by Virality Score, then near-matches.",
    ),
    hook_type: z.string().min(1).optional().describe(
        "Only hooks of this spoken or text hook type (e.g. " +
            "`tutorial_promise`). The vendor's GET /v1/hooks/types lists " +
            "the current values.",
    ),
    visual_hook_type: z.enum([
        "text_hook",
        "extreme_closeup",
        "before_state",
        "shocking_image",
        "aesthetic_setup",
        "person_speaking_to_camera",
        "motion_action",
        "crowded_scene",
        "mystery_object",
        "dramatic_zoom",
        "animal_pet",
        "product_reveal",
    ]).optional().describe("Only hooks whose first frame is of this type."),
    content_type: z.enum(["video", "slideshow", "all"]).optional().describe(
        "Hooks from videos (vendor default), slideshows, or both.",
    ),
    platform: zPlatform.optional().describe("Only hooks from this platform."),
    category: z.enum([
        "art_design",
        "automotive",
        "beauty",
        "business_career",
        "crafts_diy",
        "education",
        "entertainment",
        "fashion",
        "finance",
        "fitness",
        "food_beverage",
        "gaming",
        "health_wellness",
        "home_garden",
        "kids_content",
        "lifestyle",
        "music",
        "news_politics",
        "parenting_family",
        "pets",
        "real_estate",
        "relationships_dating",
        "religion_spirituality",
        "science_nature",
        "sports",
        "tech",
        "travel",
        "other",
    ]).optional().describe("Content category of the source video."),
    language: z.string().length(2).optional().describe(
        "ISO language code (en, es, pt).",
    ),
    min_views: z.number().int().min(0).optional().describe(
        "Only hooks from videos with at least this many views.",
    ),
    limit: zLimit.optional().describe(
        "Hooks per page, 1-100 (vendor default 20).",
    ),
    page: zPage.optional().describe(
        "Page number, 1-indexed (vendor default 1).",
    ),
}).strict();
