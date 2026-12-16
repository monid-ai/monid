import { z } from "zod";
import { zLimit, zPage, zPlatform } from "../../../schema/common.ts";

/** GET /v1/content-trends query, mirrored from the vendor OpenAPI. */
export const zContentTrendsQuery = z.object({
    limit: zLimit.optional().describe(
        "Trends per page, 1-100 (vendor default 50).",
    ),
    page: zPage.optional().describe(
        "Page number, 1-indexed (vendor default 1).",
    ),
    lifecycle: z.string().min(1).optional().describe(
        "Comma-separated stages: new, rising, peaking, fading, archived " +
            "(vendor default: the four live stages).",
    ),
    platform: zPlatform.optional().describe(
        "Only trends with at least one example video on this platform.",
    ),
    made_with_ai_tool: z.boolean().optional().describe(
        "Only trends made (or not made) with an AI tool.",
    ),
    is_sound_meme: z.boolean().optional().describe(
        "Only trends built (or not built) around a sound meme.",
    ),
    brand_safety: z.enum(["safe", "caution"]).optional().describe(
        "Only trends with this brand-safety rating.",
    ),
    language: z.string().length(2).optional().describe(
        "Spoken or on-screen language, ISO 639-1 (en, es, pt).",
    ),
    region: z.string().min(2).max(5).optional().describe(
        "Where the trend is concentrated: ISO 3166-1 alpha-2 (US, GB, BR) " +
            "or `mixed`.",
    ),
    client_fit: z.enum([
        "b2b_saas",
        "clinic_healthcare",
        "consumer_brand",
        "local_business",
    ]).optional().describe(
        "Only trends whose fit for this kind of client is yes or maybe.",
    ),
    sort: z.enum(["default", "newest", "creators_7d", "views"]).optional()
        .describe(
            "default (live trends, most creators in 7 days first), newest, " +
                "creators_7d, views.",
        ),
    examples: z.number().int().min(0).max(16).optional().describe(
        "Example videos per trend, 0-16 (vendor default 3).",
    ),
}).strict();
