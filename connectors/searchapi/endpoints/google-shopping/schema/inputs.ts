import { z } from "zod";

/**
 * `GET /search?engine=google_shopping` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/google-shopping (D25).
 */
export const zQuery = z.object({
    q: z.string().describe(
        "The product search query.",
    ),
    location: z.string().optional().describe(
        'City-level origin of the search, e.g. "Austin,Texas,United States"; the most popular match for the name is used.',
    ),
    uule: z.string().optional().describe(
        "Google's encoded location, instead of `location`.",
    ),
    gl: z.string().optional().describe(
        "Two-letter country code of the search, e.g. us.",
    ),
    hl: z.string().optional().describe(
        "Interface language code, e.g. en.",
    ),
    page: z.number().int().min(1).max(100).optional().describe(
        "1-based page of results, up to 100.",
    ),
    num: z.number().int().min(1).max(100).optional().describe(
        "Products per page.",
    ),
    tbs: z.string().optional().describe(
        "Advanced filter parameter.",
    ),
    sort_by: z.enum([
        "price_low_to_high",
        "price_high_to_low",
        "rating_high_to_low",
    ]).optional().describe(
        "Sort results by specific criteria.",
    ),
    price_min: z.string().regex(/^\d+([.,]\d+)?$/).optional().describe(
        "Minimum price in the local currency of `gl`, e.g. 2.50 or 2,50; 0 sets no minimum.",
    ),
    price_max: z.string().regex(/^(?![0.,]*$)\d+([.,]\d+)?$/).optional()
        .describe(
            "Maximum price in the local currency of `gl`, e.g. 100 or 99,99; more than 0.",
        ),
    condition: z.enum(["new", "used"]).optional().describe(
        "Filter by product condition.",
    ),
    shoprs: z.string().optional().describe(
        "Encoded filter values for strict filtering.",
    ),
    include_favicon: z.boolean().optional().describe(
        "Include seller favicon URLs in results.",
    ),
    include_base_images: z.boolean().optional().describe(
        "Include base64 image URLs in results.",
    ),
}).strict();
