import { z } from "zod";
import { zIsoDate, zNoQuery, zPlatform } from "../../../schema/common.ts";

/**
 * "lat,lng,km" with the radius held to the vendor's 0.1-200 km: 200 (or
 * 200.0...), 1-199.x, or 0.1-0.9x.
 */
const NEAR =
    /^-?\d+(\.\d+)?,-?\d+(\.\d+)?,(200(\.0+)?|1\d{2}(\.\d+)?|[1-9]\d?(\.\d+)?|0\.[1-9]\d*)$/;

/**
 * POST /v1/search/videos body, mirrored from the vendor OpenAPI. Left out
 * on purpose: `scope` and `agent_id`. The binding always searches
 * `virlo_library`; the `my_research` and `agent` scopes read the one shared
 * vendor account's own research, which belongs to no caller.
 */
export const zSearchVideosBody = z.object({
    cursor: z.string().min(1).optional().describe(
        "Opaque cursor from `next_cursor` of an earlier answer: serves the " +
            "next page of the same search in the same order. Expires after " +
            "1 hour.",
    ),
    topics: z.array(z.string().min(1)).max(6).optional().describe(
        "What the videos are about, up to 6. One idea each, alternatives " +
            'for the same idea joined with "|" ("skin barrier|barrier ' +
            'repair"). Every item must match.',
    ),
    looks_like: z.string().min(1).max(300).optional().describe(
        "What is on screen or how the video is made, in plain words " +
            '("faceless", "talking head", "UGC", "no AI").',
    ),
    platforms: z.array(zPlatform).optional().describe(
        "One platform, or leave it out for all three.",
    ),
    posted_after: zIsoDate.optional().describe(
        "Posted on or after this date (YYYY-MM-DD).",
    ),
    posted_before: zIsoDate.optional().describe(
        "Posted on or before this date (YYYY-MM-DD).",
    ),
    creator_followers_min: z.number().int().min(0).optional().describe(
        "The creator's followers, at least.",
    ),
    creator_followers_max: z.number().int().min(0).optional().describe(
        "The creator's followers, at most.",
    ),
    views_min: z.number().int().min(0).optional().describe("Views, at least."),
    views_max: z.number().int().min(0).optional().describe("Views, at most."),
    likes_min: z.number().int().min(0).optional().describe("Likes, at least."),
    engagement_rate_min: z.number().min(0).optional().describe(
        "Engagement rate floor in percent ((likes + comments + shares) / " +
            "views x 100). 5 = 5%.",
    ),
    engagement_rate_max: z.number().min(0).optional().describe(
        "Engagement rate ceiling in percent.",
    ),
    virality_min: z.number().optional().describe(
        "Virality Score floor: 10 promising, 18 strong, 25 very strong, " +
            "35 exceptional.",
    ),
    outliers_only: z.boolean().optional().describe(
        "Only videos that far outperformed their creator's follower count.",
    ),
    regions: z.array(z.string().length(2)).optional().describe(
        "Where the video was posted from: ISO 3166 alpha-2 codes (US, GB, " +
            "BR), any of them.",
    ),
    places: z.array(z.string().min(1)).optional().describe(
        "Beta. Only videos whose creator tagged one of these places on " +
            'TikTok or Instagram ("chadstone", "bondi", "3000"). ["*"] = ' +
            "any tagged place.",
    ),
    near: z.array(z.string().regex(NEAR)).optional().describe(
        'Beta. Only videos tagged within a radius of a point: "lat,lng,km"' +
            ' (radius 0.1-200 km), e.g. "-37.8136,144.9631,5".',
    ),
    languages: z.array(z.string().length(2)).optional().describe(
        "Spoken or written language: ISO 639-1 codes (en, es, pt), any of " +
            "them.",
    ),
    creator_type: z.enum(["individual", "brand"]).optional().describe(
        "Who posts: an individual person or a brand account.",
    ),
    sort: z.enum(["most_viral", "most_views", "newest", "rising"]).optional()
        .describe(
            "most_viral (Virality Score, the vendor default), most_views, " +
                "newest, rising (gaining views fastest right now).",
        ),
    content_types: z.array(z.enum(["video", "slideshow"])).optional()
        .describe(
            'What to return: ["video"] (the vendor default), ["slideshow"] ' +
                "(photo carousels, as a separate `slideshows` list), or both.",
        ),
    page: z.number().int().min(1).max(40).optional().describe(
        "Page number, 25 videos a page (vendor default 1). Each page that " +
            "holds results is billed.",
    ),
}).strict();

export { zNoQuery };
