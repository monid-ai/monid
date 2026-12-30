import { z } from "zod";

/**
 * khadinakbar/tiktok-shop-creators-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~tiktok-shop-creators-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zTiktokShopCreatorsScraperBody = z.object({
    searchQueries: z.array(z.string()).describe(
        "Use this when you want to find TikTok creators by niche, product category, brand, or creator style. Accepts one query per line, for example tiktok shop finds, beauty creator, or kitchen gadgets. Defaults to the prefilled example for quick testing. Not for scraping videos, comments, followers, or ...",
    ).optional(),
    creatorUsernames: z.array(z.string()).describe(
        "Use this when you already know which creators to check, for example from a brand list or an earlier run. Accepts TikTok usernames, @usernames or profile links, one per item. Each one is looked up on its own (full profile: complete bio, emails, link-in-bio page email, Shop-seller flag, account age...",
    ).optional(),
    maxProfilesPerQuery: z.number().int().min(1).max(10000).describe(
        "Use this to cap how many TikTok user-search profiles are inspected for each query. Accepts integers from 1 to 10000. Defaults to 50 and the prefill is 25 for fast tests. This is a scan cap, not the final saved creator count.",
    ).optional(),
    maxPagesPerQuery: z.number().int().min(1).max(500).describe(
        "Use this as a safety cap for search pagination on each TikTok user search. Accepts integers from 1 to 500. Defaults to 10 and the prefill is 1 for quick checks. Not a result limit by itself.",
    ).optional(),
    maxProfilesScanned: z.number().int().min(1).max(50000).describe(
        "Use this to cap public showcase checks across the whole run. Accepts integers from 1 to 50000. Defaults to 500 and the prefill is 25. This is the main billing guard for showcase lookup costs. Free Apify plan runs check up to 50 profiles per run.",
    ).optional(),
    maxTotalCreators: z.number().int().min(1).max(50000).describe(
        "Use this to cap saved TikTok Shop creator rows across all queries. Accepts integers from 1 to 50000. Defaults to 50 and the prefill is 10. This prevents accidental overbilling on broad keyword batches. Free Apify plan runs return up to 25 creators per run.",
    ).optional(),
    discoveryMode: z.enum(["auto", "shopTaggedVideos", "profiles"]).describe(
        "Auto (default) first searches videos and keeps creators whose video carries a TikTok Shop product tag (in our tests they had a shop almost every time), then fills up from account search if you asked for more creators than the tagged videos gave. 'Shop-tagged videos' uses only the tagged-video rou...",
    ).optional(),
    requireShowcaseProducts: z.boolean().describe(
        "Use this to save only creators with public TikTok Shop showcase products. Defaults to true because this actor is for TikTok Shop creator discovery. Set false to save searched creator profiles even when no showcase products are found. This does not fetch full product reviews.",
    ).optional(),
    minFollowerCount: z.number().int().min(0).describe(
        "Use this to keep only creator profiles at or above a follower threshold. Accepts 0 or any positive integer, for example 10000 for micro-influencer discovery. Defaults to 0, which keeps all returned profiles. This filter is applied before showcase lookup when follower data is available.",
    ).optional(),
    maxFollowerCount: z.number().int().min(0).describe(
        "Use this to keep only creators at or below a follower count, for example 100000 to find micro-influencers for outreach. Accepts 0 or a positive integer. Defaults to 0, which means no maximum. Applied before the paid shop check, so skipped profiles cost nothing.",
    ).optional(),
    requireBioEmail: z.boolean().describe(
        "Use this to keep only creators who wrote an email address in their public TikTok bio. Applied before the paid showcase check, so skipped profiles cost nothing. Defaults to false. Emails in bios are uncommon, so expect few rows; leave off for broad discovery.",
    ).optional(),
    minUnitsSold: z.number().int().min(0).describe(
        "Use this to keep only creators whose showcase products sold at least this many units in total. Counts the products shown in the row (see Max Showcase Products Per Creator). Accepts 0 or a positive integer. Defaults to 0, which keeps every creator with a showcase. The profile check is still charge...",
    ).optional(),
    minShowcaseProducts: z.number().int().min(0).max(50).describe(
        "Use this to keep only creators with at least this many products in their public TikTok Shop showcase, for example 3 to skip creators with a single token item. Counts the products read for the row (see Max Showcase Products Per Creator). Accepts 0 to 50. Defaults to 0 (no minimum). Applied after t...",
    ).optional(),
    minAverageRating: z.number().describe(
        "Use this to keep only creators whose showcase products average at least this star rating (0 to 5), for example 4.5 for well-reviewed products. Products without a rating are ignored. Defaults to 0 (no minimum). Applied after the paid shop check.",
    ).optional(),
    minAveragePrice: z.number().describe(
        "Use this to keep only creators who promote higher-priced products, for example 50 for premium brands. The average is taken over the showcase products in the row, in the row's own currency (USD for the US shop). Defaults to 0 (no minimum). Applied after the paid shop check.",
    ).optional(),
    maxAveragePrice: z.number().describe(
        "Use this to keep only creators who promote lower-priced products, for example 25 for impulse-buy items. Creators with no readable product price are dropped when this is set. Defaults to 0 (no maximum). Applied after the paid shop check.",
    ).optional(),
    bioIncludes: z.array(z.string()).describe(
        "Use this to target a niche you cannot search for directly. Add words such as skincare or mom; a profile is checked only if its display name or bio contains at least one (case-insensitive). Applied BEFORE the paid shop check, so skipped profiles cost nothing. Leave empty to check every profile found.",
    ).optional(),
    bioExcludes: z.array(z.string()).describe(
        "Use this to avoid unwanted accounts, for example agency, giveaway or fanpage. A profile whose display name or bio contains any of these words (case-insensitive) is skipped BEFORE the paid shop check, so it costs nothing. Leave empty to skip nothing.",
    ).optional(),
    enrichProfiles: z.boolean().describe(
        "Use this when you want contact details. For each creator that passes your filters, the Actor looks up the full TikTok profile: the complete bio (search results show only a short one, so emails are usually missing there), the bio link, whether they are a Shop seller and the account's creation date...",
    ).optional(),
    onlyWithEmail: z.boolean().describe(
        "Use this for outreach lists. Switches on profile enrichment and keeps only creators who have an email in their full bio or on their link-in-bio page. Every candidate is looked up before the cut (and charged the enrichment event), so expect to pay for more lookups than rows; in a small test, four ...",
    ).optional(),
    verifiedOnly: z.boolean().describe(
        "Use this when you only want TikTok profiles marked verified or with a verification label. Defaults to false so discovery is broad. Set true for brand safety, public figures, or official creator research. Not all public profiles expose identical verification metadata.",
    ).optional(),
    excludePrivateAccounts: z.boolean().describe(
        "Use this to skip profiles marked private by TikTok. Defaults to true because private accounts are weak TikTok Shop outreach candidates. Set false if private-account metadata still helps your research. This does not bypass privacy settings or return private content.",
    ).optional(),
    maxShowcaseProductsPerCreator: z.number().int().min(1).max(50).describe(
        "Use this to cap showcase products attached to each creator. Accepts integers from 1 to 50. Defaults to 5 for campaign shortlisting. This controls row size and does not change how many profiles are checked.",
    ).optional(),
    maxShowcasePagesPerCreator: z.number().int().min(1).max(5).describe(
        "Use this to cap search pagination for each creator showcase. Accepts integers from 1 to 5. Defaults to 1 for predictable cost. Increase only when you need more public product examples per creator. This is not a product-detail scraper.",
    ).optional(),
    showcaseRegion: z.enum(["US"]).describe(
        "TikTok Shop region used for the public showcase check. Only the US shop is currently available from the data source; other regions return nothing, so they are not offered. Defaults to US. Not a creator-location filter.",
    ).optional(),
    sortBy: z.enum([
        "relevance",
        "unitsSold",
        "salesValue",
        "followers",
        "avgLikesPerVideo",
    ]).describe(
        "Use 'Search order' for the normal fast run. Any other option ranks every qualifying creator found (up to Max Profiles Scanned) and returns the best first: 'Units sold' by total units sold across the showcase products, 'Sales value' by estimated showcase sales (price times units sold), 'Followers'...",
    ).optional(),
    excludeUsernames: z.array(z.string()).describe(
        "Use this to leave out creators you already contacted or work with. Accepts TikTok usernames, @usernames or profile links, one per item. They are skipped before the paid shop check, so they cost nothing. Defaults to empty.",
    ).optional(),
    onlyNewSinceLastRun: z.boolean().describe(
        "Use this for a weekly or daily monitor. When on, creators delivered by an earlier run with the same Monitor name are skipped before the paid shop check, so each run returns only new creators and you never pay twice for the same one. The list of delivered usernames is kept in a storage in your own...",
    ).optional(),
    monitorName: z.string().describe(
        "Use this to keep several monitors apart when 'Only creators not delivered before' is on, for example 'beauty-us' and 'gadgets-us'. Letters, numbers and hyphens only (30 characters at most). Defaults to 'default'.",
    ).optional(),
    checkConcurrency: z.number().int().min(0).max(12).describe(
        "Use this to change how many shop checks run in parallel. Accepts 0 to 12. Defaults to 0, which picks automatically: 4 at a time for runs of up to 100 checks and 8 at a time for bigger runs. Lower it if the data source slows down; raising it does not change what you are charged.",
    ).optional(),
});
