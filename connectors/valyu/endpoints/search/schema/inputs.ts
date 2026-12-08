import { z } from "zod";
import {
    zCountryCode,
    zResponseLength,
    zSearchDate,
    zSourceBiases,
} from "../../../schema/common.ts";

// Vendor mirror: https://docs.valyu.ai/api-reference/endpoint/search
// OpenAPI v2.3.0 (verified 2026-12-08). Defaults are left to Valyu.
export const zValyuSearchBody = z.strictObject({
    query: z.string().describe("Natural-language search query."),
    max_num_results: z.number().int().min(1).max(20)
        .describe("Result cap, default 5. Standard API limit: 20.")
        .optional(),
    search_type: z.enum(["all", "web", "proprietary", "news"])
        .describe("Source category: all, web, proprietary, or news.")
        .optional(),
    max_price: z.number().positive()
        .describe(
            "Request cost budget cap (default 1000). Pre-checked against worst-case cost; not a plain total-dollar cap.",
        )
        .optional(),
    relevance_threshold: z.number().min(0).max(1)
        .describe("Minimum relevance score (0.0-1.0) after reranking.")
        .optional(),
    included_sources: z.array(z.string())
        .describe(
            "Domains, URLs, dataset IDs, presets, 'web', or 'collection:NAME' to include.",
        )
        .optional(),
    excluded_sources: z.array(z.string())
        .describe("Domains, URLs, dataset IDs, or presets to exclude.")
        .optional(),
    scope_policy: z.enum(["advisory", "strict"])
        .describe(
            "How included_sources applies to datasets: advisory (default) or strict (1-128 dataset IDs only; skips web).",
        )
        .optional(),
    source_biases: zSourceBiases.nullable()
        .describe(
            "Soft source ranking biases: domain or URL path keys mapped to integers from -5 to +5.",
        )
        .optional(),
    instructions: z.string().max(500)
        .describe(
            "Natural-language ranking instructions (max 500 chars; ignored when fast_mode is true).",
        )
        .optional(),
    category: z.string().max(500)
        .describe("Deprecated by Valyu; use instructions instead.")
        .optional(),
    is_tool_call: z.boolean()
        .describe("Whether the request originates from an AI tool call.")
        .optional(),
    response_length: zResponseLength.optional(),
    start_date: zSearchDate.optional(),
    end_date: zSearchDate.optional(),
    country_code: zCountryCode.optional(),
    fast_mode: z.boolean()
        .describe(
            "Lower latency: searches web and financial data in parallel; incompatible with search_type: proprietary.",
        )
        .optional(),
    url_only: z.boolean()
        .describe("URL-only retrieval; requires search_type web or news.")
        .optional(),
    historical_cache: z.boolean()
        .describe("Prefer cached snapshots within the requested date window.")
        .optional(),
    historical_cache_strict: z.enum(["off", "prefer", "only"])
        .describe("Snapshot policy when historical_cache is true.")
        .optional(),
    include_abstracts: z.boolean()
        .describe("Expand PubMed search to the complete abstract corpus.")
        .optional(),
    include_image_links: z.boolean()
        .describe(
            "Keep image URLs in markdown content (default true); false replaces images with alt text.",
        )
        .optional(),
    hls_coverage: z.enum(["hls", "increased_coverage"])
        .describe(
            "Coverage for Wiley Health & Life Sciences (wiley/wiley-hls): licensed only or blended with open-access.",
        )
        .optional(),
});
