import { z } from "zod";

/**
 * `GET /search?engine=google_trends` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/google-trends (D25).
 */
export const zQuery = z.object({
    q: z.string().optional().describe(
        "Up to five comma-separated keywords, 100 characters each; required for GEO_MAP, and for TIMESERIES unless `cat` is set.",
    ),
    data_type: z.enum([
        "TIMESERIES",
        "GEO_MAP",
        "RELATED_TOPICS",
        "RELATED_QUERIES",
    ]).describe(
        "Which data to return.",
    ),
    geo: z.string().optional().describe(
        "Country or region code; worldwide when absent.",
    ),
    tz: z.number().int().min(-1439).max(1439).optional().describe(
        "Timezone offset in minutes from UTC.",
    ),
    time: z.string().optional().describe(
        "Time range, e.g. today 12-m or now 7-d, or two YYYY-MM-DD dates separated by a space.",
    ),
    cat: z.string().optional().describe(
        "Category to filter results.",
    ),
    region: z.enum(["COUNTRY", "REGION", "DMA", "CITY"]).optional().describe(
        "Resolution level for geographic data (defaults to CITY when geo is specified, otherwise COUNTRY).",
    ),
    gprop: z.enum(["", "images", "news", "froogle", "youtube"]).optional()
        .describe(
            "Google property to search within.",
        ),
}).strict();
