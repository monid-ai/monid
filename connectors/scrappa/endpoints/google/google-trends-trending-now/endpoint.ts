import { defineEndpoint } from "@shared/core";
import { zGoogleTrendsTrendingNowQueryParams } from "./schema/inputs.ts";

/** GET /google-trends/trending-now — Google Trends Trending Now. */
export default defineEndpoint({
    meta: {
        displayName: "Google Trends Trending Now",
        summary:
            "Get the searches that are trending right now in a country, with volume, growth and related news.",
        description:
            "List what is trending on Google right now in a country: the query, when the trend started and whether it is still active, estimated search volume, percentage increase, categories, the related queries in its breakdown and linked news articles. Choose the window (last 4, 24, 48 or 168 hours), sort by relevance, title, volume or recency, filter by category and show only active trends. Suited to newsrooms, social media planning and trend-jacking. For one keyword's history use scrappa#google-trends/interest.",
        docsUrl:
            "https://scrappa.co/docs/google-trends-api/google_trends_trending_now",
        categories: ["seo", "news-search"],
        notes: [
            "`geo` is required (a country code such as `US` or `DE`). `hours` is 4, 24, 48 or 168.",
            "`num_news` sets how many linked news articles come with each trend; the default is none.",
        ],
    },
    request: { method: "GET", path: "/google-trends/trending-now" },
    input: {
        schema: {
            queryParams: zGoogleTrendsTrendingNowQueryParams,
        },
    },
});
