import { z } from "zod";
import { zNoQuery } from "../../../schema/common.ts";

/**
 * POST /v1/agents body for a ONE-TIME agent, mirrored from the vendor
 * OpenAPI. The binding always sends `is_recurring: false` (see the
 * endpoint's `toRequest`). Left out on purpose: `is_recurring`, `cadence`
 * and `autopilot` (recurring-only), and `meta_ads_enabled` / the
 * `meta_ads` platform (an ads collection this binding does not price).
 */
export const zAgentRunBody = z.object({
    intent: z.string().min(1).describe(
        'What to research, in one plain sentence, e.g. "Viral ' +
            'protein-recipe videos for a fitness brand". Drives keyword ' +
            "quality and on-topic filtering.",
    ),
    keywords: z.array(z.string().min(1)).min(1).max(50).describe(
        "Search terms to collect videos for, 1-50 (a leading `#` is " +
            "stripped).",
    ),
    name: z.string().min(1).optional().describe(
        "A name for the research (the vendor names it from the intent " +
            "when left out).",
    ),
    platforms: z.array(z.enum(["youtube", "tiktok", "instagram"])).min(1)
        .optional().describe(
            "Platforms to collect from (vendor default: all three).",
        ),
    exclude_keywords: z.array(z.string().min(1)).optional().describe(
        "Noise words to filter out, matched as whole words against " +
            "captions and hashtags (researching Apple the company? exclude " +
            "`recipe`, `fruit`).",
    ),
    exclude_keywords_strict: z.boolean().optional().describe(
        "Also match `exclude_keywords` against what is said in the video " +
            "(vendor default false).",
    ),
    data_intelligence_enabled: z.boolean().optional().describe(
        "Add Virlo's AI breakdown of each video (hook, format, topics, " +
            "sentiment, brand safety and more). Adds 100 credits and makes " +
            "the run take longer (vendor default false).",
    ),
    english_only: z.boolean().optional().describe(
        "Only English-language content (vendor default true). False " +
            "collects any language.",
    ),
}).strict();

export { zNoQuery };
