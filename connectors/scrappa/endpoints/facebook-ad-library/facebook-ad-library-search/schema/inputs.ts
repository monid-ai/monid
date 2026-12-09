import { z } from "zod";

/** `GET /facebook-ad-library/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zFacebookAdLibrarySearchQueryParams = z.object({
    query: z.string().min(1).max(500).describe(
        "One of query or page_id is required. Keyword to search for in public ads. Either query or page_id is required.",
    ).optional(),
    page_id: z.string().max(30).regex(new RegExp("^\\d+$")).describe(
        "One of query or page_id is required. Numeric advertiser page id. Either query or page_id is required.",
    ).optional(),
    country: z.string().max(2).regex(new RegExp("^[A-Za-z]{2}$")).describe(
        "Two-letter ISO country code to restrict the search to.",
    ).optional(),
    ad_type: z.enum([
        "ALL",
        "POLITICAL_AND_ISSUE_ADS",
        "CREDIT_ADS",
        "FINANCIAL_PRODUCTS_AND_SERVICES_ADS",
        "EMPLOYMENT_ADS",
        "HOUSING_ADS",
        "UNCATEGORIZED_ADS",
    ]).describe(
        "Ad category to filter by: ALL, POLITICAL_AND_ISSUE_ADS, CREDIT_ADS, FINANCIAL_PRODUCTS_AND_SERVICES_ADS, EMPLOYMENT_ADS, HOUSING_ADS or UNCATEGORIZED_ADS.",
    ).optional(),
    media_type: z.enum([
        "ALL",
        "IMAGE",
        "MEME",
        "IMAGE_AND_MEME",
        "VIDEO",
        "NONE",
    ]).describe(
        "Creative format to filter by: ALL, IMAGE, MEME, IMAGE_AND_MEME, VIDEO or NONE.",
    ).optional(),
    active_status: z.enum(["ALL", "ACTIVE", "INACTIVE"]).describe(
        "Restrict to currently running ads (ACTIVE), stopped ads (INACTIVE) or both (ALL).",
    ).optional(),
    "publisher_platforms[]": z.array(z.enum([
        "facebook",
        "instagram",
        "audience_network",
        "messenger",
        "threads",
    ])).describe(
        "Restrict to ads placed on given platforms, such as facebook, instagram or audience_network. Pass the parameter more than once to allow several platforms.",
    ).optional(),
    start_date: z.number().int().min(1).describe(
        "Only return ads that were delivered on or after this date, given as a Unix timestamp in seconds and rounded down to the UTC day. Ads that started earlier but still ran on or after that day are included.",
    ).optional(),
    search_type: z.enum(["keyword_unordered", "keyword_exact_phrase"]).describe(
        "keyword_unordered (default) or keyword_exact_phrase. Keyword search only.",
    ).optional(),
    "sort_data[mode]": z.enum([
        "total_impressions",
        "relevancy_monthly_grouped",
    ])
        .describe(
            "Sort by total_impressions (default order) or relevancy_monthly_grouped.",
        ).optional(),
    "sort_data[direction]": z.enum(["desc", "asc"]).describe(
        "Sort direction: desc (default) or asc.",
    ).optional(),
    cursor: z.string().max(8192).describe(
        "Pagination cursor taken from pagination.next_cursor of the previous response. Pass it unchanged. Cursors for deep pages are short tokens that stay valid for 24 hours.",
    ).optional(),
    include_total: z.enum(["0", "1", "true", "false"]).describe(
        "Set to 1 to add total_results (first page only, about 30 ads on that page). Same one credit.",
    ).optional(),
}).strict();
