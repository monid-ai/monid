import { defineEndpoint } from "@shared/core";
import { zGoogleTrendsTrendingNowQueryParams } from "./schema/inputs.ts";

/** GET /google-trends/trending-now — Google Trends Trending Now. */
export default defineEndpoint({
    meta: {
        displayName: "Google Trends Trending Now",
        summary:
            "Get the searches that are trending right now in a country, with volume, growth and related queries.",
        description:
            "List what is trending on Google right now in a country: the query, when the trend started and whether it is still active, estimated search volume, percentage increase, categories, and the related queries in its breakdown. Each trend also has a `news_articles` field, but Google Trends currently embeds no news, so it is always empty. Choose the window (last 4, 24, 48 or 168 hours), sort by relevance, title, volume or recency, filter by category and show only active trends. Suited to newsrooms, social media planning and trend-jacking. For one keyword's history use scrappa#google-trends/interest.",
        docsUrl:
            "https://scrappa.co/docs/google-trends-api/google_trends_trending_now",
        categories: ["seo", "news-search"],
        notes: [
            "`geo` is required (a country code such as `US` or `DE`). `hours` is 4, 24, 48 or 168.",
            "`news_articles` is always an empty array, because Google Trends currently embeds no news. `num_news` (0 to 5) is accepted but brings no articles; a value above 0 only adds a `notice` field to the output.",
        ],
    },
    request: { method: "GET", path: "/google-trends/trending-now" },
    input: {
        schema: {
            queryParams: zGoogleTrendsTrendingNowQueryParams,
        },
    },
});
