import { z } from "zod";
import { zNoQuery, zPlatform } from "../../../schema/common.ts";

/**
 * POST /v1/search/creators body, mirrored from the vendor OpenAPI. `scope`
 * is left out: `virlo_library` is its only value today, and the binding
 * always sends it (see the endpoint's `toRequest`).
 */
export const zSearchCreatorsBody = z.object({
    topics: z.array(z.string().min(1)).max(6).optional().describe(
        "What their videos are about, one idea each, alternatives joined " +
            'with "|" ("skincare|skin care"). Every item must match.',
    ),
    bio_keywords: z.string().min(1).optional().describe(
        "One word the creator uses for themselves in their bio " +
            '("dermatologist", "nurse").',
    ),
    platforms: z.array(zPlatform).optional().describe(
        "One platform, or leave it out for all three.",
    ),
    creator_followers_min: z.number().int().min(0).optional().describe(
        "Followers, at least.",
    ),
    creator_followers_max: z.number().int().min(0).optional().describe(
        "Followers, at most.",
    ),
    creator_type: z.enum(["individual", "brand"]).optional().describe(
        "An individual person or a brand account.",
    ),
    sort: z.enum(["top_performing", "rising", "most_followers"]).optional()
        .describe(
            "top_performing (their typical video against their audience " +
                "size, the vendor default), rising (only creators whose " +
                "typical video beats their follower count), most_followers.",
        ),
    page: z.number().int().min(1).max(40).optional().describe(
        "Page number, 25 creators a page (vendor default 1). Each page " +
            "that holds results is billed.",
    ),
}).strict();

export { zNoQuery };
