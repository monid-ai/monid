import { z } from "zod";

const CATEGORIES = "entertainment, memes, sports, fashion_beauty, " +
    "gaming_tech, lifestyle, politics, news";

/** GET /v1/topic-trends/today query, mirrored from the vendor OpenAPI. */
export const zTopicTrendsTodayQuery = z.object({
    region: z.string().min(2).max(10).optional().describe(
        "Trend region (vendor default `global`). Supported on 2026-12-04: " +
            "global, us, ca, br, gb, fr, au, sg. An unknown code is a vendor " +
            "400 listing the available regions, not charged.",
    ),
    category: z.string().min(1).optional().describe(
        "Only topics in these categories, comma-separated: " + CATEGORIES +
            ".",
    ),
    exclude_category: z.string().min(1).optional().describe(
        "Leave out topics in these categories, comma-separated. Pop " +
            "culture without politics: `politics,news`.",
    ),
    top_exemplars: z.number().int().min(0).max(20).optional().describe(
        "Example videos per topic, 0-20 (vendor default 5). 0 omits them.",
    ),
    limit: z.number().int().min(1).max(100).optional().describe(
        "Most topics to return, in ranking order (vendor default: all of " +
            "today's topics).",
    ),
}).strict();
