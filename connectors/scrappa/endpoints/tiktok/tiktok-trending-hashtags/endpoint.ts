import { defineEndpoint } from "@shared/core";
import { zTiktokTrendingHashtagsQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/trending/hashtags — TikTok Trending Hashtags. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Trending Hashtags",
        summary:
            "Get the top 3 trending TikTok hashtags of a country over 7 or 30 days, with post counts, views and top creators.",
        description:
            "Get the country-level hashtag ranking of TikTok Creative Center: the top 3 trending hashtags for a country over the last 7 or 30 days, each with its rank, number of posts, video views, industry, a popularity curve and its top creators. TikTok caps the list at three items per country. Suited to marketing research and spotting trends early. List the videos of a hashtag with scrappa#tiktok/challenges/posts.",
        docsUrl: "https://scrappa.co/docs/tiktok/tiktok_trending_hashtags",
        categories: ["tiktok"],
        notes: [
            "`country_code` is a two-letter ISO country code such as `US`. `time_range` is 7 or 30 (days), default 7. The list never exceeds three items.",
        ],
    },
    request: { method: "GET", path: "/tiktok/trending/hashtags" },
    input: {
        schema: {
            queryParams: zTiktokTrendingHashtagsQueryParams,
        },
    },
});
