import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zFacebookSearchAdsQueryParams } from "./schema/inputs.ts";

/** GET /v1/facebook/search_ads: ads by keyword, with creatives and run dates. */
export default defineEndpoint({
    meta: {
        displayName: "Facebook Ad Library Search",
        summary: "Returns the ads in Meta's public Ad Library that match a " +
            "keyword, most impressions first.",
        description: "Returns the ads in Meta's public Ad Library that " +
            "match a keyword, most impressions first. Each has its " +
            "advertiser, run days, whether it's active, where it ran " +
            "(Facebook, Instagram, Messenger, Threads or Audience " +
            "Network) and its creatives' headline, text, link, call to " +
            "action and media. Political ads add the payer and Meta's " +
            "impression, reach and spend ranges.",
        docsUrl: "https://socialtap.dev/docs/reference/facebook/search-ads/",
        categories: ["facebook"],
        notes: [
            "advertiser.id is the Page's own ID. Facebook's posts and " +
            "comments name a Page by its profile ID: join them to an " +
            "advertiser by username, not id.",
            "Meta groups ads that share a creative and text " +
            "(collation_id), and each ad in a group comes back as its " +
            "own item.",
            "languages, targeting and EU reach by country are empty or " +
            "null in search results.",
        ],
    },
    request: { method: "GET", path: "/v1/facebook/search_ads" },
    input: { schema: { queryParams: zFacebookSearchAdsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
