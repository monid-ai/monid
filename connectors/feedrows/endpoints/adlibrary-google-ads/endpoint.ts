import { defineEndpoint } from "@shared/core";
import { zAdlibraryGoogleAdsPage, zAnswer } from "../../schema/outputs.ts";
import { zAdlibraryGoogleAdsQueryParams } from "./schema/inputs.ts";

/** GET /adlibrary/google/ads
 *  One FeedRows credit for a page with rows, none for an empty one
 *  (provider.ts, BILLING). */
export default defineEndpoint({
    meta: {
        displayName: "Search Google Ads Transparency Center",
        summary:
            "An advertiser's or a website's ads on Google Search, YouTube, " +
            "Shopping, Maps and Play.",
        description:
            "Returns ads from Google's Ads Transparency Center, newest first, " +
            "1 to 100 per page: format, first and last day shown, number of " +
            "days shown, image or video, and preview link, with Google's " +
            "approximate total. Look up by advertiser id, advertiser name, a " +
            "Transparency Center link, or a website (`domain`: every " +
            "advertiser's ads that lead to it); narrow by region, Google " +
            "platform, format and days shown. Use it to see what a competitor " +
            "runs on Google and YouTube. Google shows no spend or keywords " +
            "here. For Facebook and Instagram ads use feedrows#facebook/ads.",
        docsUrl: "https://feedrows.com/openapi.json",
        categories: ["seo", "youtube"],
        notes: [
            "Give one of advertiser_id, advertiser, domain or url for the " +
            "first page, then cursor alone.",
        ],
    },
    request: { method: "GET", path: "/adlibrary/google/ads" },
    input: { schema: { queryParams: zAdlibraryGoogleAdsQueryParams } },
    output: { schema: zAnswer(zAdlibraryGoogleAdsPage) },
});
