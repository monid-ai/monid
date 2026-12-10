import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/linkedin/search_ads` query parameters. */
export const zLinkedinSearchAdsQueryParams = z.object({
    query: z.string().max(200).describe(
        "Words in the ad, the advertiser's name or the payer's line, or " +
            "company IDs with commas, as search_by says.",
    ),
    search_by: z.enum(["keyword", "advertiser", "advertiser_id", "payer"])
        .describe(
            "What query names. keyword: words in the ad. advertiser: words in " +
                "the advertiser's name, fuzzy, so other companies match too. " +
                "advertiser_id: numeric company IDs, exact. payer: words in the " +
                'ad\'s "Paid for by" line. Default: keyword.',
        ).optional(),
    advertiser: z.string().max(200).describe(
        "Only ads of advertisers with these words in their name, for a " +
            "keyword or payer search: fuzzy, so other companies match too. " +
            "Not with advertiser_id.",
    ).optional(),
    advertiser_id: z.string().max(500).describe(
        "Only these companies' ads, for a keyword or payer search: numeric " +
            "IDs with commas, or a link by ID (linkedin.com/company/1035, " +
            "the LinkedIn Ad Library Ad API's advertiser.url). The LinkedIn " +
            "Profile API returns a company's ID.",
    ).optional(),
    country: z.string().describe(
        "Region: an ISO 3166-1 alpha-2 country code such as US or BR " +
            "(case-insensitive). Only ads shown in this country. Omit it for " +
            "every country.",
    ).optional(),
    countries: z.string().max(750).describe(
        "Only ads shown in any of these countries: ISO 3166-1 alpha-2 " +
            "codes with commas. Not with country.",
    ).optional(),
    sort: z.enum(["newest", "oldest"]).describe(
        "Order of the results. Both go by when each ad started running. " +
            "Default: newest.",
    ).optional(),
    since: z.string().describe(
        "Only items at or after this time: RFC 3339 (2026-10-01T12:00:00Z) " +
            "or a date (2026-10-01, midnight UTC). A newest-first list stops " +
            "there, so older pages aren't fetched or charged; a list in " +
            "another order filters each page. Keeps ads that ran in the " +
            "window, in whole days: an ad that last ran before since, or " +
            "first ran from until on, is left out. A since over about a year " +
            "back is refused.",
    ).optional(),
    until: z.string().describe(
        "Only items before this time (exclusive): RFC 3339 or a date " +
            "(midnight UTC). LinkedIn's dates end yesterday or the day " +
            "before: a later until reads as that day, so the newest ads " +
            "appear only without since and until. Alone, until starts the " +
            "window about a year back.",
    ).optional(),
    ...listShape(24),
    ...zCommonShape,
}).strict();
