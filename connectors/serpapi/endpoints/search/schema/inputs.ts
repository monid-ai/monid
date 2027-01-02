import { z } from "zod";

const zQueryScalar = z.union([z.string(), z.number(), z.boolean()]);
const zQueryValue = z.union([zQueryScalar, z.array(zQueryScalar)]);

/**
 * Generic query parameters for `GET https://serpapi.com/search`.
 *
 * `engine` selects which SerpApi engine runs (e.g. `google`,
 * `google_light`, `search_index`, `google_maps`, `google_shopping`,
 * `google_news`, `google_scholar`, `youtube`, `amazon`, `bing`). Every
 * engine-specific parameter passes through via `.catchall(zQueryValue)`
 * constrained to query-string scalars or scalar arrays.
 *
 * `api_key` is owned by `auth.inject` and stripped if supplied by a
 * caller.
 */
export const zSerpApiSearchQueryParams = z.object({
    engine: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/).describe(
        "SerpApi engine identifier (e.g. 'google', 'google_light', " +
            "'search_index', 'google_maps', 'google_shopping', " +
            "'google_news', 'google_scholar', 'youtube', 'amazon', 'bing').",
    ),
    q: z.string().min(1).optional().describe(
        "Search query. Required by most engines; some engines use " +
            "engine-specific keys (e.g. `search_query` for YouTube, " +
            "`k` for Amazon).",
    ),
    output: z.enum(["json", "md"]).optional().describe(
        "Response format: 'json' (default) or 'md' (Markdown).",
    ),
    no_cache: z.boolean().optional().describe(
        "Force a fresh search instead of serving a cached result.",
    ),
}).catchall(zQueryValue);
