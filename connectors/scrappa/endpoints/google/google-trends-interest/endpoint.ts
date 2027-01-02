import { defineEndpoint } from "@shared/core";
import { zGoogleTrendsInterestQueryParams } from "./schema/inputs.ts";

/** GET /google-trends/interest — Google Trends Interest Over Time. */
export default defineEndpoint({
    meta: {
        displayName: "Google Trends Interest Over Time",
        summary:
            "Get the relative search interest for a keyword over time on Google Trends.",
        description:
            "Fetch the Google Trends interest-over-time curve for a keyword: a timeline of dated points with a 0-100 relative value, plus the average, maximum and minimum. Choose the region (geo, such as US or DE), the window (1 hour up to 5 years or all time) and the surface (web, images, news, YouTube or shopping search). Values are relative to the peak of the window, not absolute search counts. Suited to seasonality, demand checks and comparing a topic's rise and fall. For what is spiking right now use scrappa#google-trends/trending-now.",
        docsUrl:
            "https://scrappa.co/docs/google-trends-api/google_trends_interest",
        categories: ["seo", "web-search"],
        notes: [
            "Values are relative (100 is the peak of the chosen window and region), not search volumes.",
            "`q` takes up to 5 comma-separated terms of at most 100 characters each; an empty term is refused.",
            "`time_range` is one of 1h, 4h, 1d, 7d, 30d, 90d, 1y, 5y, all. `geo` is a country code such as `US` or `DE`, or `Worldwide`.",
        ],
    },
    request: { method: "GET", path: "/google-trends/interest" },
    input: {
        schema: {
            queryParams: zGoogleTrendsInterestQueryParams,
        },
    },
});
