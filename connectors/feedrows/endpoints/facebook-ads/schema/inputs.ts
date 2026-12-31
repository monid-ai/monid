import { z } from "zod";

/** GET /facebook/ads query params, mirrored from
 *  https://feedrows.com/openapi.json (2026-12-30). */
export const zFacebookAdsQueryParams = z.object({
    q: z.string().min(1).max(200).describe(
        "Words to search the Ad Library for (`running shoes`), as typed " +
            "into its search box. Give `q` or `url` for the first page.",
    ).optional(),
    url: z.string().min(1).max(500).describe(
        "An advertiser page: its link (`https://www.facebook.com/nike`), " +
            "username (`nike`) or numeric page id. Or an Ad Library link " +
            "copied from the address bar: all its filters are kept, and a link " +
            "to one ad (`?id=...`) returns that ad.",
    ).optional(),
    country: z.string().min(1).max(3).describe(
        "Where the ads were shown, a two-letter country code (`US`, `GB`, " +
            "`DE`; `UK` is read as `GB`), or `ALL` for every country. Default " +
            "ALL.",
    ).optional(),
    status: z.enum(["active", "inactive", "all"]).describe(
        "Ads running now (`active`), ads that ended (`inactive`), or both " +
            "(`all`). Default active.",
    ).optional(),
    ad_type: z.enum([
        "all",
        "political_and_issue_ads",
        "housing_ads",
        "employment_ads",
        "credit_ads",
    ]).describe(
        "Every ad, or only the ads of one special category. Default all.",
    ).optional(),
    media_type: z.enum([
        "all",
        "image",
        "video",
        "meme",
        "image_and_meme",
        "none",
    ]).describe(
        "Only ads with images, videos, memes, images and memes, or no " +
            "media at all. Default all.",
    ).optional(),
    platforms: z.string().min(1).describe(
        "Only ads shown on these platforms, comma-separated " +
            "(`facebook,instagram`). Any of facebook, instagram, " +
            "audience_network, messenger, threads, whatsapp.",
    ).optional(),
    languages: z.string().min(1).describe(
        "Only ads in these languages, two-letter codes, comma-separated " +
            "(`en,es`).",
    ).optional(),
    date_from: z.string().min(1).describe(
        "Only ads shown on or after this day, a date (`2026-11-01`) or an " +
            "age (`30 days`, `2w`, `3 months`). An ad that started earlier but " +
            "still ran then is included, as in the Ad Library.",
    ).optional(),
    date_to: z.string().min(1).describe(
        "Only ads shown on or before this day, a date (`2026-11-30`) or an " +
            "age (`7 days`).",
    ).optional(),
    exact_phrase: z.boolean().describe(
        "Match `q` as an exact phrase. Default False.",
    ).optional(),
    sort: z.enum(["default", "impressions_high", "impressions_low"]).describe(
        "The Ad Library's own order (`default`), or by impressions, most " +
            "first (`impressions_high`) or fewest first (`impressions_low`).",
    ).optional(),
    cursor: z.string().min(1).max(8000).describe(
        "The `next_cursor` of the previous page, exactly as returned. " +
            "Leave it out for the first page.",
    ).optional(),
}).strict();
