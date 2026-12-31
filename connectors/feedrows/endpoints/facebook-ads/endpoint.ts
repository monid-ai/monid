import { defineEndpoint } from "@shared/core";
import { zAnswer, zFacebookAdsPage } from "../../schema/outputs.ts";
import { zFacebookAdsQueryParams } from "./schema/inputs.ts";

/** GET /facebook/ads
 *  One FeedRows credit for a page with rows, none for an empty one
 *  (provider.ts, BILLING). */
export default defineEndpoint({
    meta: {
        displayName: "Search the Meta Ad Library",
        summary:
            "Ads from the Meta Ad Library by keyword or advertiser Page, with " +
            "creatives and dates.",
        description:
            "Returns ads from Meta's Ad Library (Facebook, Instagram, " +
            "Messenger, Threads, Audience Network), up to 30 on the first page " +
            "and 10 on every later one: the advertiser Page, start and end " +
            "dates, platforms, format, text, headline, link and call to " +
            "action, images, videos and carousel cards. Political and issue " +
            "ads also carry who paid, spend, impressions and reach. Search by " +
            "words (`q`), by advertiser (`url`: a Page link, username or id) " +
            "or with an Ad Library link; narrow by country, active or ended, " +
            "ad type, media type, platform, language and days shown. Use it " +
            "for competitor ad research. Spend and impressions of ordinary " +
            "commercial ads are not public and come back empty. For ads on " +
            "Google and YouTube use feedrows#adlibrary/google/ads.",
        docsUrl: "https://feedrows.com/openapi.json",
        categories: ["facebook", "instagram"],
        notes: [
            "Give q or url for the first page, then cursor alone.",
            "A page of 30 ads is large (about 700 KB), because every image, " +
            "video and card address is kept.",
        ],
    },
    request: { method: "GET", path: "/facebook/ads" },
    input: { schema: { queryParams: zFacebookAdsQueryParams } },
    output: { schema: zAnswer(zFacebookAdsPage) },
});
