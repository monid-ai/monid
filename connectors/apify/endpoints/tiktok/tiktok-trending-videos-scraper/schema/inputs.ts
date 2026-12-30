import { z } from "zod";

/**
 * khadinakbar/tiktok-trending-videos-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~tiktok-trending-videos-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zTiktokTrendingVideosScraperBody = z.object({
    feed: z.enum(["explore", "foryou", "weeklyChart"]).describe(
        "Which TikTok list to read. 'explore' is TikTok's curated trending feed (default, 21 categories). 'foryou' is the mixed For You feed. 'weeklyChart' is TikTok's weekly Top 100 videos chart for one country, with weekly views, organic views and 6-second view rate (set 'Chart country' below). This is ...",
    ).optional(),
    categories: z.array(
        z.enum([
            "All",
            "Singing & Dancing",
            "Comedy",
            "Sports",
            "Anime & Comics",
            "Relationship",
            "Shows",
            "Lipsync",
            "Daily Life",
            "Beauty Care",
            "Games",
            "Society",
            "Outfit",
            "Cars",
            "Food",
            "Animals",
            "Family",
            "Drama",
            "Fitness & Health",
            "Education",
            "Technology",
        ]),
    ).describe(
        "Explore categories to collect, for example Food, Comedy, Technology. Leave empty or choose All for the general feed. Categories apply to the default US feed; other countries use the general feed. Ignored for the For You feed. Several categories can be combined and results are de-duplicated.",
    ).optional(),
    maxResults: z.number().int().min(1).max(500).describe(
        "Maximum videos to return for each country (1–500; the weekly chart has 100 per country). Runs usually finish in seconds. Each returned video is one billed result. Free Apify plan runs return up to 10 videos per run.",
    ).optional(),
    region: z.enum([
        "",
        "US",
        "GB",
        "IN",
        "BR",
        "MX",
        "ID",
        "JP",
        "KR",
        "DE",
        "FR",
        "TR",
        "RU",
        "ES",
        "IT",
        "CA",
        "AU",
        "AR",
        "CO",
        "TH",
        "VN",
        "NL",
        "PL",
        "SA",
        "AE",
        "SG",
        "PH",
        "MY",
        "NG",
        "ZA",
        "CL",
        "PE",
        "TW",
        "PK",
        "BD",
        "EG",
        "AT",
        "BE",
        "BG",
        "BY",
        "CZ",
        "DK",
        "FI",
        "GR",
        "HU",
        "IE",
        "IL",
        "IQ",
        "IS",
        "KH",
        "KW",
        "LB",
        "LT",
        "LV",
        "MA",
        "MM",
        "NO",
        "NZ",
        "OM",
        "PT",
        "QA",
        "RO",
        "SK",
        "SE",
        "CH",
        "UA",
        "UZ",
    ]).describe(
        "Two-letter country code, for example US, GB, DE. Leave empty for the default US-centered feed. Other countries return the general trending feed for that country (no categories, caption-language filter or outlier sort). If a country is not supported the run says so. Use 'Countries' to collect seve...",
    ).optional(),
    regions: z.array(z.string()).describe(
        'Several two-letter country codes in one run, for example ["US","GB","DE"] (up to 5). Overrides the single Country field. Max videos applies to each country.',
    ).optional(),
    chartCountry: z.enum(["US", "JP", "VN", "TH", "ID"]).describe(
        "Weekly chart only: the country of the Top 100 chart. TikTok publishes it for US, JP, VN, TH and ID. The newest week appears a few days after it ends; the run uses the newest published week.",
    ).optional(),
    chartSortBy: z.enum(["views", "engagement", "sixSecondViews"]).describe(
        "Weekly chart only: rank the Top 100 by views, engagement rate or 6-second view rate (share of viewers who watched at least 6 seconds).",
    ).optional(),
    organicOnly: z.boolean().describe(
        "Weekly chart only: leave out videos whose reach came from paid promotion.",
    ).optional(),
    minPlays: z.number().int().min(0).describe(
        "Only keep videos with at least this many views. 0 = no minimum.",
    ).optional(),
    minLikes: z.number().int().min(0).describe(
        "Only keep videos with at least this many likes. 0 = no minimum.",
    ).optional(),
    minEngagementRate: z.number().describe(
        "Only keep videos where (likes + comments + shares) / views is at least this percent (0–100). Example: 5 keeps videos with 5% or higher. 0 = no minimum.",
    ).optional(),
    postedWithinDays: z.number().describe(
        "Only keep videos published in the last N days (0–365). Example: 2 keeps videos from the last 48 hours. 0 = any age.",
    ).optional(),
    language: z.string().describe(
        "Only keep videos whose caption language matches this code, for example en, es, pt. Leave empty for all languages.",
    ).optional(),
    excludeAds: z.boolean().describe("Drop videos TikTok marks as ads.")
        .optional(),
    sortBy: z.enum([
        "feed",
        "plays",
        "engagement",
        "playsPerHour",
        "newest",
        "outlier",
    ]).describe(
        "Order of the results. 'feed' keeps TikTok's own order. 'playsPerHour' finds videos taking off right now. 'outlier' finds videos that reached far more people than the creator's follower count.",
    ).optional(),
    onlyNew: z.boolean().describe(
        "Skip videos already returned by an earlier run with the same monitor name. Use with a schedule to get only fresh trending videos each time. The seen list is kept for 30 days.",
    ).optional(),
    monitorName: z.string().describe(
        'Name of the seen-videos list used by "Only new videos". Use a different name per schedule or project. Letters, numbers and dashes only.',
    ).optional(),
    compact: z.boolean().describe(
        "Return only the main fields (link, caption, creator, views, likes, comments, shares, engagement, hashtags, cover, week). Good for AI agents and small spreadsheets.",
    ).optional(),
    excludeEmptyFields: z.boolean().describe(
        "Drop fields that have no value for a video (empty text, empty lists, unknown numbers).",
    ).optional(),
    descriptionMaxLength: z.number().int().min(0).max(5000).describe(
        "Cut captions longer than this many characters (0–5000). 0 = full caption.",
    ).optional(),
});
