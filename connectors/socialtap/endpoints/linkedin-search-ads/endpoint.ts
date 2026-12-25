import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLinkedinSearchAdsQueryParams } from "./schema/inputs.ts";

/** GET /v1/linkedin/search_ads: ads by keyword, advertiser or payer. */
export default defineEndpoint({
    meta: {
        displayName: "LinkedIn Ad Library Search",
        summary: "Returns ads from LinkedIn's public Ad Library by " +
            "keyword, advertiser, company ID or payer, newest or oldest " +
            "first, filtered by country and run days.",
        description: "Returns ads from LinkedIn's public Ad Library by " +
            "keyword, advertiser, company ID or payer, newest or oldest " +
            "first, filtered by country and run days. Each is the " +
            "library's card: ID and link, advertiser name and logo, " +
            "format, headline, the start of its text, images, video " +
            "cover, carousel slides and document pages.",
        docsUrl: "https://socialtap.dev/docs/reference/linkedin/search-ads/",
        categories: ["linkedin"],
        notes: [
            "Results are the library's cards: payer, run dates, " +
            "impressions, targeting, destination, call to action, video " +
            "file and full text are null.",
            "The advertiser's ID and link are null too, unless the request " +
            "names exactly one company by ID, whose ads these all are.",
            "After the matching ads come company discovery ads, which have " +
            "no number: their ID is employer-brand-<company>-<channel>.",
            'A word as common as "the" finds only company discovery ads, ' +
            "then platform_limit. Within one company's ads such a word " +
            "is dropped, and as advertiser it filters nothing.",
            "An ad LinkedIn deleted stays listed with is_active false. " +
            "is_active is null on every other ad, as the library shows " +
            "no status.",
            "advertiser and advertiser_id narrow a keyword or payer search " +
            "only, and not together; country and countries not together " +
            "either. Those combinations return invalid_input.",
        ],
    },
    request: { method: "GET", path: "/v1/linkedin/search_ads" },
    input: { schema: { queryParams: zLinkedinSearchAdsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
