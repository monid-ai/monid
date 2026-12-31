import { z } from "zod";

/** GET /adlibrary/google/ads query params, mirrored from
 *  https://feedrows.com/openapi.json (2026-12-30). */
export const zAdlibraryGoogleAdsQueryParams = z.object({
    advertiser_id: z.string().min(1).regex(/^AR\d{20}$/).describe(
        "An advertiser's id from the Ads Transparency Center: AR followed " +
            "by 20 digits, as in its link.",
    ).optional(),
    advertiser: z.string().min(1).max(200).describe(
        "An advertiser's name (`Nike`): its best match in the Ads " +
            "Transparency Center is used. An advertiser link from " +
            "adstransparency.google.com works too.",
    ).optional(),
    domain: z.string().min(1).max(500).describe(
        "A website (`nike.com`): the ads that lead to it, from every " +
            "advertiser.",
    ).optional(),
    url: z.string().min(1).max(500).describe(
        "A link from adstransparency.google.com: an advertiser, or a " +
            "website search (its filters are kept).",
    ).optional(),
    region: z.string().min(1).describe(
        "Where the ads were shown: a two-letter country code (`US`, `GB`, " +
            "`DE`), a country name, or `anywhere` (the default).",
    ).optional(),
    platform: z.enum(["all", "search", "youtube", "shopping", "maps", "play"])
        .describe("Only ads shown on one Google platform. Default all.")
        .optional(),
    format: z.enum(["all", "text", "image", "video"]).describe(
        "Only ads of one format. Default all.",
    ).optional(),
    date_from: z.string().min(1).describe(
        "Only ads shown on or after this day: a date (`2026-11-01`) or an " +
            "age (`30 days`, `2 weeks`, `3 months`).",
    ).optional(),
    date_to: z.string().min(1).describe(
        "Only ads shown on or before this day: a date (`2026-11-01`) or an " +
            "age (`30 days`, `2 weeks`, `3 months`).",
    ).optional(),
    limit: z.number().int().min(1).max(100).describe(
        "Ads per page, 1 to 100. Default 40.",
    ).optional(),
    cursor: z.string().min(1).max(8000).describe(
        "The `next_cursor` of the previous page, exactly as returned. " +
            "Leave it out for the first page.",
    ).optional(),
}).strict();
