import { z } from "zod";

// plutonus/douyin-scraper build 0.1.63, actorDefinition.input.
// Curated from apify:scaffold to retain the published list and string constraints.
export const zDouyinScraperBody = z.object({
    keywords: z.array(
        z.string().min(1).max(128).regex(
            /^(?!\s)(?![\s\S]*\s$)[^\p{Cc}\p{Cs}]+$/u,
        )
            .describe(
                "Exact keyword without control characters or surrounding whitespace.",
            ),
    ).min(1).max(50).meta({ uniqueItems: true }),
    max_results: z.number().int().min(1).max(2000)
        .describe(
            "Maximum unique results per keyword. Omission sets no numeric target.",
        )
        .optional(),
    sort: z.enum(["general", "latest", "most_liked"]).optional(),
    publish_time: z.enum(["unlimited", "one_day", "one_week", "half_year"])
        .optional(),
    duration: z.enum(["unlimited", "under_1m", "one_to_five", "over_5m"])
        .optional(),
    enrich_creators: z.boolean().optional(),
    enrich_creator_mixes: z.boolean().optional(),
    research_report: z.boolean().optional(),
    creator_research: z.boolean().optional(),
    content_research: z.boolean().optional(),
    media_max_items: z.number().int().min(1).max(2000)
        .describe(
            "Maximum MP4 selections across all keywords. Omit to skip MP4 downloads.",
        )
        .optional(),
    download_covers: z.boolean().optional(),
    download_slideshow_images: z.boolean().optional(),
    media_kvs_name: z.string().min(1).max(63)
        .regex(/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/).optional(),
});
