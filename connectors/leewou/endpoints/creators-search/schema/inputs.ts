import { z } from "zod";
import { zPlatform } from "../../../schema/common.ts";

/** Leewou `POST /v1/creators/search` body (OpenAPI `SearchRequest`,
 *  https://api.leewou.com/v1/openapi.json, 2026-12-09). Two top-level
 *  fields are left out: `exclude_saved` and `exclude_hidden` filter
 *  against the calling workspace's own saved and hidden creators, which
 *  here is the operator's workspace, shared by every caller. The endpoint
 *  sends `exclude_hidden: false` itself, since Leewou defaults it to true;
 *  `exclude_saved` defaults to false. */

/** An integer range; set min, max or both. */
export const zRange = z.strictObject({
    min: z.number().int().min(0).describe("Inclusive lower bound.").optional(),
    max: z.number().int().min(0).describe("Inclusive upper bound.").optional(),
}).describe("An integer range; set min, max or both.");

export const zCreatorFilters = z.strictObject({
    followers: zRange.describe(
        "Followers (YouTube: subscribers), both ends inclusive and exact. Bounds go in steps of 1,000 below 5,000 and of 5,000 from there (1,000, 2,000 … 5,000, 10,000, 15,000 …): the index can't filter in between, so other values are refused with the nearest valid ones.",
    ).optional(),
    engagement_rate: z.strictObject({
        min: z.number().min(0).max(1).describe(
            "A share between 0 and 1 (0.25 = 25%).",
        ).optional(),
        max: z.number().min(0).max(1).describe(
            "A share between 0 and 1 (0.25 = 25%).",
        ).optional(),
    }).describe(
        "Engagement rate bound as a fraction (0.02 = 2%), min or max (one at a time). max goes in whole percents (0.01, 0.02 …). Rows a hair outside the bound are left out.",
    ).optional(),
    avg_likes: zRange.describe(
        "Average likes per post. Rows a hair outside the range (the index rounds) are left out.",
    ).optional(),
    avg_views: zRange.describe(
        "Average views per video (Instagram: reels plays). Rows a hair outside the range are left out where rows carry the figure (TikTok, YouTube).",
    ).optional(),
    avg_shares: zRange.describe("TikTok only. Average shares per video.")
        .optional(),
    avg_saves: zRange.describe("TikTok only. Average saves per video.")
        .optional(),
    posts_count: zRange.describe("Posts (YouTube: videos) published.")
        .optional(),
    follower_growth: z.strictObject({
        months: z.number().int().min(1).max(6).describe(
            "Period, 1 to 6 months: growth compares the creator's latest monthly reading with the one this many months earlier. Default: 1.",
        ).optional(),
        min: z.number().min(-1).max(10).describe(
            "Minimum follower (YouTube: subscriber) growth over the period, as a fraction (0.1 = +10%).",
        ),
    }).optional(),
    likes_growth: z.strictObject({
        months: z.number().int().min(1).max(6).describe(
            "Period, 1 to 6 months: growth compares the creator's latest monthly reading with the one this many months earlier. Default: 1.",
        ).optional(),
        min: z.number().min(-1).max(10).describe(
            "Minimum total likes growth over the period, as a fraction (0.1 = +10%).",
        ),
    }).describe("TikTok only. Growth of the creator's total likes.").optional(),
    views_growth: z.strictObject({
        months: z.number().int().min(1).max(6).describe(
            "Period, 1 to 6 months: growth compares the creator's latest monthly reading with the one this many months earlier. Default: 1.",
        ).optional(),
        min: z.number().min(-1).max(10).describe(
            "Minimum total views growth over the period, as a fraction (0.1 = +10%).",
        ),
    }).describe("YouTube only. Growth of the channel's total views.")
        .optional(),
    last_posted_within_days: z.number().int().min(30).max(365).describe(
        "Posted at least once in this many days (30 or more).",
    ).optional(),
    locations: z.array(z.union([
        z.number().int().gt(0),
        z.string().min(1).max(100),
    ])).max(10).describe(
        'Where the creator says they are based, as the platform records it; matches any of them. On YouTube this is the country the channel owner set, so it also returns channels set to that country that post in other languages for audiences elsewhere. To find creators who reach people in a country, use audience.locations (e.g. [{"location": "United Kingdom", "min_share": 0.3}]), alone or with this filter.',
    ).optional(),
    gender: z.enum(["male", "female", "known", "neutral"]).describe(
        "known: male or female. neutral: accounts the index classes as neither (often brands, pages and groups).",
    ).optional(),
    username: z.strictObject({
        value: z.string().min(1).max(100),
        match: z.enum(["prefix", "exact"]).describe("Default: prefix.")
            .optional(),
    }).describe(
        "Handles starting with (prefix) or equal to (exact) this value, without @.",
    ).optional(),
    category: z.string().min(1).max(100).describe(
        'Instagram only. The account category shown on the profile, from GET /v1/dictionaries/categories (e.g. "Fitness Trainer").',
    ).optional(),
    age: z.strictObject({
        min: z.enum(["18", "25", "35", "45", "65"]).optional(),
        max: z.enum(["18", "25", "35", "45", "65"]).optional(),
    }).describe("The creator's age bracket bounds.").optional(),
    language: z.string().min(2).max(40).describe(
        'The language the creator posts in: an ISO 639-1 code ("en") or its name ("English", "Español"). GET /v1/dictionaries/languages.',
    ).optional(),
    is_verified: z.boolean().describe(
        "true: verified accounts only; false: unverified only.",
    ).optional(),
    private_accounts: z.enum(["exclude", "only"]).describe(
        "Instagram and TikTok. exclude: public accounts only; only: private accounts only. Default: both. Private accounts have no public posts to analyze.",
    ).optional(),
    has_email: z.boolean().describe(
        "Only creators with a public contact email (get it with POST /v1/creators/contacts). TikTok creators list one less often than Instagram and YouTube creators, so set this when you need to email them.",
    ).optional(),
    has_phone: z.boolean().describe("Only creators with a public phone number.")
        .optional(),
    contacts: z.strictObject({
        all_of: z.array(
            z.enum([
                "email",
                "phone",
                "instagram",
                "tiktok",
                "youtube",
                "twitter",
                "facebook",
                "snapchat",
                "telegram",
                "whatsapp",
                "linktree",
                "twitch",
                "pinterest",
                "linkedin",
                "viber",
                "wechat",
                "weibo",
                "vk",
                "tumblr",
                "skype",
                "kik",
                "line",
                "kakao",
            ]),
        ).max(23).describe("Has every one of these.").optional(),
        any_of: z.array(
            z.enum([
                "email",
                "phone",
                "instagram",
                "tiktok",
                "youtube",
                "twitter",
                "facebook",
                "snapchat",
                "telegram",
                "whatsapp",
                "linktree",
                "twitch",
                "pinterest",
                "linkedin",
                "viber",
                "wechat",
                "weibo",
                "vk",
                "tumblr",
                "skype",
                "kik",
                "line",
                "kakao",
            ]),
        ).max(23).describe("Has at least one of these.").optional(),
        none_of: z.array(
            z.enum([
                "email",
                "phone",
                "instagram",
                "tiktok",
                "youtube",
                "twitter",
                "facebook",
                "snapchat",
                "telegram",
                "whatsapp",
                "linktree",
                "twitch",
                "pinterest",
                "linkedin",
                "viber",
                "wechat",
                "weibo",
                "vk",
                "tumblr",
                "skype",
                "kik",
                "line",
                "kakao",
            ]),
        ).max(23).describe("Has none of these.").optional(),
    }).describe(
        "Public contact channels on the profile: email, phone, other social accounts, messengers, Linktree.",
    ).optional(),
    bio: z.string().min(1).max(200).describe(
        "A phrase that must appear in the bio.",
    ).optional(),
    bio_phrases: z.strictObject({
        all_of: z.array(z.string().min(1).max(100)).max(10).describe(
            "The bio contains every one of these.",
        ).optional(),
        any_of: z.array(z.string().min(1).max(100)).max(10).describe(
            "The bio contains at least one of these.",
        ).optional(),
        none_of: z.array(z.string().min(1).max(100)).max(10).describe(
            "The bio contains none of these.",
        ).optional(),
    }).describe("Several bio phrases with all/any/none logic.").optional(),
    has_audience_data: z.literal(true).describe(
        "Only creators whose audience has been analyzed (audience filters and reports need it).",
    ).optional(),
    has_contacts: z.literal(true).describe(
        "Only creators with at least one public contact channel.",
    ).optional(),
    account_types: z.array(z.enum(["personal", "business", "creator"])).max(3)
        .describe(
            'Instagram only. ["personal", "creator"] leaves brand and business pages out.',
        ).optional(),
    interests: z.array(z.string().min(1).max(80)).max(10).describe(
        "Instagram only. Interest ids or names from GET /v1/dictionaries/interests. Matches any of them.",
    ).optional(),
    brands: z.array(z.union([
        z.number().int().gt(0),
        z.string().min(1).max(100),
    ])).max(10).describe(
        "Instagram only. Creator has affinity with any of these brands.",
    ).optional(),
    sponsored_brands: z.array(z.union([
        z.number().int().gt(0),
        z.string().min(1).max(100),
    ])).max(10).describe(
        "Instagram only. Creator posted sponsored content for any of these brands.",
    ).optional(),
    has_sponsored_posts: z.boolean().describe(
        "Instagram only. Creator has posted sponsored content.",
    ).optional(),
    is_official_artist: z.boolean().describe(
        "YouTube only. true: official artist channels only; false: every other channel.",
    ).optional(),
}).describe("Filters on the creator.");

export const zContentFilters = z.strictObject({
    topics: z.array(z.string().min(1).max(80)).max(10).describe(
        'Topic tags from GET /v1/dictionaries/topics, e.g. ["#vegan"]. Each must be a known tag on this platform (vocabularies differ per platform); several tags are matched together as one topic.',
    ).optional(),
    keywords: z.string().min(1).max(200).describe(
        'Words in post captions (YouTube: video titles, descriptions and transcripts). Words are stemmed and all must match, so use the one or two words that define the niche ("budget travel", not "budget travel tips for students"): each extra word narrows the results. Results come most relevant first (sort keyword_relevance) unless you set sort.by: the creators who post about the words most lead, so the first pages are the strongest. Add creator.followers.min to skip very small accounts, and raise it for bigger creators in the niche while keeping this sort; sort.by followers ranks every account that has mentioned the words, so large general pages lead.',
    ).optional(),
    exclude_keywords: z.string().min(1).max(200).describe(
        "Leave out creators whose captions (YouTube: titles, descriptions and transcripts) contain these words. Not together with keywords.",
    ).optional(),
    hashtags: z.array(z.string().min(1).max(80)).max(20).describe(
        "Instagram and TikTok. Used any of these hashtags (with or without #). Find hashtags with GET /v1/dictionaries/hashtags.",
    ).optional(),
    exclude_hashtags: z.array(z.string().min(1).max(80)).max(20).describe(
        "Instagram and TikTok. Leave out creators who used any of these hashtags.",
    ).optional(),
    mentions: z.array(z.string().min(1).max(80)).max(20).describe(
        "Instagram and TikTok. Mentioned any of these accounts (handles, with or without @; find them with GET /v1/creators/lookup). With hashtags, a creator who used any of the hashtags or mentioned any of the accounts matches.",
    ).optional(),
    exclude_mentions: z.array(z.string().min(1).max(80)).max(20).describe(
        "Instagram and TikTok. Leave out creators who mentioned any of these accounts.",
    ).optional(),
    similar_to: z.string().min(1).max(100).regex(/^@?[A-Za-z0-9._-]+$/)
        .describe(
            "Instagram and YouTube. Creators whose content resembles this creator (one handle).",
        ).optional(),
}).describe("Filters on what the creator posts.");

export const zAudienceFilters = z.strictObject({
    locations: z.array(z.strictObject({
        location: z.union([
            z.number().int().gt(0),
            z.string().min(1).max(100),
        ]).describe(
            'A location id from GET /v1/dictionaries/locations, or one place by name: a country ("France", "USA") or a city with its country or US state ("Paris, France", "Austin, TX"). A region such as "Europe" is refused: list its countries. To search everywhere, leave the filter out. TikTok and YouTube match countries only; a city or state is searched as its country.',
        ),
        min_share: z.number().min(0).max(1).describe(
            "A share between 0 and 1 (0.25 = 25%). Default: 0.05.",
        ).optional(),
    })).max(10).describe(
        'Audience in any of these places, each at least min_share of it (default 0.05). The recommended way to find creators for a country\'s audience: e.g. [{"location": "United Kingdom", "min_share": 0.3}].',
    ).optional(),
    gender: z.strictObject({
        value: z.enum(["male", "female"]),
        min_share: z.number().min(0).max(1).describe(
            "A share between 0 and 1 (0.25 = 25%). Default: 0.5.",
        ).optional(),
    }).optional(),
    ages: z.array(z.strictObject({
        range: z.enum(["18-24", "25-34", "35-44", "45-64", "65+"]),
        min_share: z.number().min(0).max(1).describe(
            "A share between 0 and 1 (0.25 = 25%). Default: 0.2.",
        ).optional(),
    })).max(5).describe(
        "Audience age ranges, each at least min_share (default 0.2). The index has almost no 65+ audiences.",
    ).optional(),
    language: z.strictObject({
        code: z.string().min(2).max(40).describe(
            'An ISO 639-1 code ("en") or the language\'s name ("English").',
        ),
        min_share: z.number().min(0).max(1).describe(
            "A share between 0 and 1 (0.25 = 25%). Default: 0.2.",
        ).optional(),
    }).optional(),
    interests: z.array(z.strictObject({
        interest: z.string().min(1).max(80),
        min_share: z.number().min(0).max(1).describe(
            "A share between 0 and 1 (0.25 = 25%). Default: 0.3.",
        ).optional(),
    })).max(10).describe(
        "Instagram only. Audience interests (ids or names from GET /v1/dictionaries/interests).",
    ).optional(),
    brands: z.array(z.union([
        z.number().int().gt(0),
        z.string().min(1).max(100),
    ])).max(10).describe(
        "Instagram only. An audience with an affinity for any of these brands (no share threshold).",
    ).optional(),
    credibility: z.strictObject({
        min: z.number().min(0).max(1).describe(
            "A share between 0 and 1 (0.25 = 25%).",
        ),
    }).describe(
        "Instagram only. Minimum share of real (non-suspicious) accounts in the audience. 0.7 to 0.8 is a sensible floor; above 0.9 very few creators remain.",
    ).optional(),
    similar_to: z.string().min(1).max(100).regex(/^@?[A-Za-z0-9._-]+$/)
        .describe(
            "Creators whose audience resembles this creator's audience (one handle).",
        ).optional(),
    source: z.enum(["followers", "engagers", "followers_or_engagers"]).describe(
        "Whose audience the share filters above (locations, gender, ages, language, interests, brands, credibility) read. followers (default): the creator's followers. engagers: the people who engage, likers on Instagram and commenters on YouTube; TikTok has no engager data, so it is refused there. followers_or_engagers: a creator matches when either their followers or their engagers pass, which finds more creators (in our tests about 10% to 35% more on Instagram and YouTube; the same on TikTok). similar_to doesn't use it.",
    ).optional(),
}).describe(
    "Filters on the creator's audience: their followers unless `source` says otherwise.",
);

export const zSearchBody = z.strictObject({
    platform: zPlatform,
    filters: z.strictObject({
        creator: zCreatorFilters.optional(),
        content: zContentFilters.optional(),
        audience: zAudienceFilters.optional(),
    }).optional(),
    sort: z.strictObject({
        by: z.enum([
            "followers",
            "engagement_rate",
            "avg_likes",
            "avg_views",
            "posts_count",
            "follower_growth",
            "likes_growth",
            "views_growth",
            "relevance",
            "keyword_relevance",
            "audience_relevance",
            "audience_location",
            "audience_language",
            "audience_gender",
            "audience_age",
            "audience_interests",
            "audience_brands",
        ]).describe(
            "Default: relevance when content.topics or content.similar_to is set; else keyword_relevance when content.keywords is set (to keep a niche and get bigger creators, raise creator.followers.min rather than sorting by followers); else audience_relevance when audience.similar_to is set; else followers. avg_views is reels plays on Instagram. likes_growth: TikTok only; views_growth: YouTube only. The growth sorts rank by the change between the creator's latest monthly reading and the one 1 month earlier, or `months` earlier when you set the matching growth filter (creator.follower_growth, likes_growth, views_growth); each row's match shows the value. audience_age: the index doesn't rank by it, so results come in followers order (warnings says so). relevance needs content.topics or content.similar_to; keyword_relevance needs content.keywords; audience_relevance needs audience.similar_to. The audience_* sorts rank by the audience share matching the audience filter of the same name (audience.locations, language, gender, ages, interests, brands), which must be set; audience_interests and audience_brands are Instagram only.",
        ).optional(),
        direction: z.enum(["desc", "asc"]).describe("Default: desc.")
            .optional(),
    }).optional(),
    metrics: z.strictObject({
        method: z.enum(["median", "mean"]).describe(
            "How per-post averages are computed: median (default, less swayed by one viral post) or mean.",
        ).optional(),
        content_type: z.enum(["all", "videos", "shorts", "streams"]).describe(
            "YouTube only. Compute the metrics from long videos, Shorts or streams only. It doesn't filter channels by what they post. Default: all.",
        ).optional(),
    }).describe(
        "What average likes, average views and engagement rate mean, in filters, sorts and the rows returned.",
    ).optional(),
    page: z.number().int().min(1).describe("1-based page number. Default: 1.")
        .optional(),
    page_size: z.number().int().min(1).max(50).describe(
        "Results per page, up to 50. Default: 15.",
    ).optional(),
});
