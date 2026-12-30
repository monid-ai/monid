import { z } from "zod";

/**
 * khadinakbar/telegram-keyword-search-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~telegram-keyword-search-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zTelegramKeywordSearchScraperBody = z.object({
    queries: z.array(z.string()).describe(
        'Public Telegram search keywords to run in one batch. Example: bitcoin. Up to 50 unique keywords per run. Use 3 letters or more: write "ai tools", not "ai". To read the history of a channel you already know, use Telegram Channel Scraper.',
    ),
    maxResultsPerQuery: z.number().int().min(1).max(100).describe(
        "The most rows saved for each keyword, from 1 to 100. Default 20. Links that no longer open are left out for free, and the Actor reads further to fill the list. If you choose several result types, each gets an equal share. Free Apify plan runs return up to 10 results per run.",
    ).optional(),
    includeTypes: z.array(z.enum(["channel", "group", "message"])).describe(
        "Which public Telegram results to save. Example: channel. Defaults to channel, group and message (posts). Each type gets an equal share of the maximum. Bots and private invite links are skipped.",
    ).optional(),
    sortBy: z.enum(["relevance", "newest", "mostSubscribers"]).describe(
        "relevance keeps the order of the search index. newest reads more posts and puts the latest first. mostSubscribers opens at least 100 matches per keyword, adds their size and puts the biggest first. The order covers the matches that this run opened. Rows are saved after all keywords are searched.",
    ).optional(),
    postedInLastDays: z.number().int().min(1).max(3650).describe(
        "Optional. Keep only posts published in this many days before the run, from 1 to 3650. Example: 365. Channels and groups are not affected. Few posts in the index are very new, so 30 days or more works best.",
    ).optional(),
    addSubscriberCounts: z.boolean().describe(
        "When on, each channel and group gets its subscriber or member count from its own public Telegram page, at no extra price. Large runs take longer. Switched on by itself when you set a minimum or maximum size, or order by most subscribers. Default off.",
    ).optional(),
    minSubscribers: z.number().int().min(0).describe(
        "Optional. Keep only channels and groups with at least this many subscribers or members. Example: 1000. Channels that show no number are left out. Posts are not affected.",
    ).optional(),
    maxSubscribers: z.number().int().min(0).describe(
        "Optional. Keep only channels and groups with at most this many subscribers or members. Example: 50000. Channels that show no number are left out. Posts are not affected.",
    ).optional(),
    includeWords: z.array(z.string()).describe(
        "Optional. Keep a row only if its title, text or username contains at least one of these words (not case sensitive). Example: gold. Removed rows cost nothing. Up to 50 words.",
    ).optional(),
    excludeWords: z.array(z.string()).describe(
        "Optional. Remove any row whose title, text or username contains one of these words. Example: giveaway. Removed rows cost nothing. Up to 50 words.",
    ).optional(),
    excludeChannels: z.array(z.string()).describe(
        "Optional. Channel names to skip: @name, name or a t.me link. Example: @examplechannel. Up to 50 entries.",
    ).optional(),
    maxPerChannel: z.number().int().min(1).max(100).describe(
        "Optional. The most rows one channel can contribute to one keyword. Useful for post searches where one channel posts the same word many times. Leave empty for no limit. Max 100.",
    ).optional(),
    oneRowPerChannel: z.boolean().describe(
        "Return each channel only once across all keywords. The kept row lists the other keywords that found it in alsoMatchedQueries. Default off.",
    ).optional(),
    language: z.string().describe(
        "Optional hint for the search index, for example en or ru. The index often returns the same rows with and without it. To get one language, write your keywords in that language.",
    ).optional(),
    onlyNew: z.boolean().describe(
        "Skip links supplied in previousResultUrls before saving or billing. Pass OUTPUT.nextResultUrls into previousResultUrls on your next run. No shared monitoring list is stored. Searches are bounded to available index pages.",
    ).optional(),
    previousResultUrls: z.array(z.string()).describe(
        "Optional caller-owned monitoring state: up to 10,000 public t.me result URLs. Use only with onlyNew. The returned rolling list retains the latest 10,000 URLs; older links can reappear after eviction.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Optional Apify proxy. Leave off for the default direct HTTP path. Enable Apify Residential if public search pages return 403/429. This is not a Telegram account session.",
    ).optional(),
});
