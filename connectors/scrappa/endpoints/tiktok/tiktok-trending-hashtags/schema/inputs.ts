import { z } from "zod";

/** `GET /tiktok/trending/hashtags` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zTiktokTrendingHashtagsQueryParams = z.object({
    country_code: z.string().min(2).max(2).describe(
        "ISO 3166 alpha-2 country code, for example US.",
    ),
    time_range: z.union([z.literal(7), z.literal(30)]).describe(
        "Trend window in days. Accepts 7 or 30. Defaults to 7.",
    ).optional(),
}).strict();
