import { z } from "zod";

/** `GET /v1/facebook/ad-library/ads` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zFacebookAdLibrarySearchAdsQueryParams = z.object({
    cursor: z.string().describe(
        "`pagination.next_cursor` from the previous page; empty for the first page.",
    ).optional(),
    include_total_count: z.boolean().describe(
        "Set to true to fill `total_count` on the first page of a search sorted by relevance. That first page then holds up to 30 ads. Defaults to false.",
    ).optional(),
    query: z.string().min(1).max(100).regex(new RegExp("\\S")).describe(
        "Search text.",
    ).optional(),
    page_id: z.string().regex(new RegExp("^\\d{1,20}$")).describe(
        "Numeric advertiser id, such as `15087023444`, from `/ad-library/advertisers/search`. One of `query` or `page_id` is required.",
    ).optional(),
    match: z.enum(["any_words", "exact_phrase"]).describe(
        "Match any of the words or the exact phrase.",
    ).optional(),
    country: z.string().regex(new RegExp("^(?:[A-Z]{2}|ALL)$")).describe(
        "ISO 3166-1 alpha-2 country, upper case, or `ALL`.",
    ).optional(),
    status: z.enum(["active", "inactive", "all"]).describe(
        "Running, stopped or both.",
    ).optional(),
    ad_type: z.enum([
        "all",
        "political_and_issue",
        "housing",
        "employment",
        "credit",
        "financial_products_and_services",
        "uncategorized",
    ]).describe("Ad category.").optional(),
    media_type: z.enum([
        "all",
        "image",
        "video",
        "meme",
        "image_and_meme",
        "none",
    ]).describe("Creative format.").optional(),
    platforms: z.array(
        z.enum([
            "facebook",
            "instagram",
            "audience_network",
            "messenger",
            "threads",
        ]),
    ).describe(
        "Only ads shown on these platforms; repeat the parameter for several.",
    ).optional(),
    languages: z.array(z.string()).describe(
        "Only ads in these ISO 639-1 languages, such as `en`; repeat for several.",
    ).optional(),
    delivered_after: z.iso.date().describe(
        "Only ads shown on this day or later.",
    )
        .optional(),
    delivered_before: z.iso.date().describe(
        "Only ads shown on this day or earlier.",
    ).optional(),
    sort: z.enum(["relevance", "time_active", "relevancy_monthly_grouped"])
        .describe("Result order.").optional(),
}).strict();
