import { z } from "zod";

/**
 * khadinakbar/tiktok-ads-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~tiktok-ads-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zTiktokAdsScraperBody = z.object({
    country: z.enum([
        "",
        "US",
        "GB",
        "CA",
        "AU",
        "DE",
        "FR",
        "IT",
        "ES",
        "NL",
        "SE",
        "RO",
        "TR",
        "SA",
        "AE",
        "ZA",
        "JP",
        "KR",
        "ID",
        "TH",
        "VN",
        "MY",
        "PH",
        "SG",
        "PK",
        "BR",
        "MX",
        "AR",
        "CO",
    ]).describe(
        'Market to pull Top Ads for. "Global" searches all markets, supports every filter (objective, Likes band, keyword) and returns up to ~400 ads per industry. A single country returns TikTok\'s public first page: about 20 ads per industry. To collect more for countries, add several industries or marke...',
    ).optional(),
    countries: z.array(z.string()).describe(
        'Optional. Several markets in one run: two-letter codes such as US, GB, DE, or GLOBAL. When set, this replaces "Country". Each market × industry pair is collected separately and duplicates are removed. Max 30 pairs per run.',
    ).optional(),
    allCountries: z.boolean().describe(
        "Collect every market TikTok's Top Ads page offers (all 28) in one run. Use with one industry: markets × industries must stay at or under 30. About 20 ads per market.",
    ).optional(),
    industry: z.enum([
        "All Industries",
        "Apparel & Accessories",
        "Apps",
        "Appliances",
        "Baby, Kids & Maternity",
        "Beauty & Personal Care",
        "Business Services",
        "E-Commerce (Non-app)",
        "Education",
        "Financial Services",
        "Food & Beverage",
        "Games",
        "Health",
        "Home Improvement",
        "Household Products",
        "Life Services",
        "News & Entertainment",
        "Pets",
        "Sports & Outdoor",
        "Tech & Electronics",
        "Travel",
        "Vehicle & Transportation",
        "Gaming",
        "E-commerce & Shopping",
        "Health & Fitness",
        "Entertainment",
        "Sports & Outdoors",
        "Finance",
        "Fashion & Apparel",
        "Technology",
        "Home & Décor",
        "Parenting & Kids",
        "Media & Entertainment",
        "News & Information",
        "Music",
    ]).describe(
        'TikTok advertiser industry. "All Industries" returns cross-industry top performers. Old names from earlier versions (for example "Gaming") still work.',
    ).optional(),
    industries: z.array(z.string()).describe(
        'Optional. Several industries by name (for example "Games", "Beauty & Personal Care") or by TikTok sub-industry ID (for example "14105000000" for Aesthetic Medicine). When set, this replaces "Industry". Each industry adds its own ads: up to ~400 on Global, about 20 per country.',
    ).optional(),
    allIndustries: z.boolean().describe(
        "Collect each of TikTok's 21 industries separately in one run (replaces Industry and Industries). Best with Country = Global. On a country it is 21 page loads, about 20 ads each.",
    ).optional(),
    period: z.enum(["7", "30", "180"]).describe(
        "TikTok's ranking window: last 7, 30 or 180 days. This is not the dates the ads ran.",
    ).optional(),
    objective: z.enum([
        "All Objectives",
        "Traffic",
        "App Installs",
        "Conversions",
        "Video Views",
        "Reach",
        "Lead Generation",
        "Product Sales",
        "App Promotion",
        "App Install",
    ]).describe(
        "Keep only ads with this campaign objective. On Global, TikTok filters before paging, so you get many matches. On a country, ads are filtered after loading TikTok's first page.",
    ).optional(),
    likesPercentile: z.enum([
        "All",
        "Top 1-20%",
        "Top 21-40%",
        "Top 41-60%",
        "Top 61-80%",
        "Top 81-100%",
    ]).describe(
        "Keep only ads in this likes performance band, as TikTok ranks them (Top 1-20% = most liked). Works with Country = Global.",
    ).optional(),
    keyword: z.string().describe(
        'Optional search word, for example "skincare" or "black friday". On Global, TikTok\'s own search finds ads by brand or product (best for keywords). On a single country, TikTok shows automated visitors only its first ~20 ads per industry, so only those whose title or brand contains the word are kept...',
    ).optional(),
    keywords: z.array(z.string()).describe(
        'Optional. Several search words, for example "serum", "protein powder", "black friday". On Global each word is its own TikTok search (up to ~400 ads each). On a country, ads whose title or brand contains any of the words are kept. Max 20 words; Global searches × industries × keywords must stay at ...',
    ).optional(),
    orderBy: z.enum(["For You", "Likes", "CTR", "Budget", "Cost"]).describe(
        '"For You" keeps TikTok\'s own ranking. "Likes" puts the most-liked ads first, "CTR" the best click-through rank first, "Budget" the highest budget level first. Sorting is applied to all ads collected for your filters.',
    ).optional(),
    maxResults: z.number().int().min(1).max(2000).describe(
        "How many ads to save (1-2,000). Global returns up to ~400 ads per industry and keyword; a single country about 20 per industry. Add industries, keywords or markets to reach larger numbers. Free Apify plan: at most 10 ads per run. If TikTok has fewer ads, the run saves what exists, finishes as PAR...",
    ).optional(),
    responseFormat: z.enum(["detailed", "concise"]).describe(
        '"concise" returns 24 core fields (good for AI agents and swipe files). "detailed" adds engagement total, all objectives, hashtags, creative insight, voice-over flag, video quality URLs and size, raw CTR and budget values, industry and objective codes and source details.',
    ).optional(),
    addBrandAndLandingPage: z.boolean().describe(
        "On (default): for each saved ad, read its public TikTok ad page to add the landing page, the advertiser's website domain and every market the ad ran in, and fill brand_name from the website when TikTok leaves it blank (brand_source says which). Adds about 1 second per 8 ads. Off: faster, TikTok l...",
    ).optional(),
    adIds: z.array(z.string()).describe(
        "Optional. Look up specific ads by ID (for example 7701732862135910401) or by their Creative Center ad link. When set, the Top Ads search is skipped and each ad is read from its own TikTok page: brand, landing page, likes, comments, shares, objective, markets and video. Up to 500 per run; each fou...",
    ).optional(),
    spotlight: z.boolean().describe(
        "Return TikTok's hand-picked Spotlight ads instead of the Top Ads search, each with TikTok's own note on why the creative works (creative_insight). Uses the Industry setting; TikTok picks about 3-5 ads per industry.",
    ).optional(),
    minDurationSeconds: z.number().int().min(0).max(600).describe(
        "Optional. Keep only ads whose video is at least this long (0-600 seconds). Applied after loading, so a filtered Global search reads at most 2 pages per 20 ads asked.",
    ).optional(),
    maxDurationSeconds: z.number().int().min(0).max(600).describe(
        "Optional. Keep only ads whose video is at most this long (0-600 seconds), for example 15 for short hooks.",
    ).optional(),
    onlyNew: z.boolean().describe(
        "Save only ads that an earlier run with the same monitor name did not save. Ads skipped this way are not charged. Good for a daily schedule.",
    ).optional(),
    monitorName: z.string().describe(
        'Name for the only-new memory, for example "beauty-us-daily". Runs with the same name share one memory. Letters, digits and dashes; max 40 characters.',
    ).optional(),
    adFormat: z.enum([
        "All Formats",
        "Spark Ads",
        "Non-Spark Ads",
        "Collection Ads",
    ]).describe(
        'TikTok does not apply an ad-format filter to public Top Ads data. Keep "All Formats". Other values stop the run with a clear message instead of returning unfiltered ads.',
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Used only for country searches, which load the public Creative Center page. Leave it as is: the Actor tries a direct connection first (cheapest), then Apify datacenter, then residential proxy. Choose a proxy here only to force one. Global, Spotlight and ad-ID runs do not use it.",
    ).optional(),
});
