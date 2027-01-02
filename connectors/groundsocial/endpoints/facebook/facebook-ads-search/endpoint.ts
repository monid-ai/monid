import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zGsFacebookFacebookAdsSearchQueryParams } from "./schema/inputs.ts";

/** GET /v1/facebook/ads/search (facebook.ads.search): 2 Groundsocial credits per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "Meta Ad Library Search",
        summary:
            "Search the Meta Ad Library by keyword: 30 ads a page with country, status, media, category, language, placement and date filters.",
        description:
            "Search the Meta Ad Library (Facebook, Instagram, Messenger, Audience " +
            "Network) by keyword or exact phrase, filtered by country, active " +
            "status, media type, ad category, language, platform and date range, " +
            "sorted by impressions, relevance or run time. Returns each ad's " +
            "creative, page, start date and platforms with a cursor for the next " +
            "page.",
        docsUrl: "https://groundsocial.dev/facebook-api",
        categories: ["facebook"],
    },
    request: { method: "GET", path: "/facebook/ads/search" },
    input: {
        schema: {
            queryParams: zGsFacebookFacebookAdsSearchQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 2 },
        },
    },
});
