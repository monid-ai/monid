import { z } from "zod";

/**
 * ethereal_wool/wechat-channels-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/ethereal_wool~wechat-channels-scraper/builds/default →
 * actorDefinition.input) on 2026-12-16 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zWechatChannelsScraperBody = z.object({
    operation: z.enum([
        "standard",
        "videoMetrics",
        "channelVideos",
        "channelSearchVideos",
        "collectionVideos",
        "videoComments",
    ]).describe(
        "Select a feed, public metrics, or the original combined inputs. Each feed item or metrics row costs one result event.",
    ).optional(),
    channels: z.array(z.string()).describe(
        "Up to 50 public finder usernames, such as a username ending in @finder returned by a channel feed.",
    ).optional(),
    videos: z.array(z.string()).describe(
        "For videoMetrics, use public WeChat share links. For videoComments, use numeric video IDs as strings.",
    ).optional(),
    collections: z.array(z.string()).describe(
        "Numeric collection IDs as strings.",
    ).optional(),
    collectionChannel: z.string().describe(
        "Optional finder username of the collection owner.",
    ).optional(),
    searchKeyword: z.string().describe("One term for channelSearchVideos.")
        .optional(),
    maxPages: z.number().int().min(1).max(50).describe(
        "Maximum pages per target and per expanded reply thread. maxItems caps the combined rows.",
    ).optional(),
    parentCommentId: z.string().describe(
        "For videoComments with one video, supply its parent comment ID as a string to start directly with replies.",
    ).optional(),
    expandReplies: z.boolean().describe(
        "Deliver top-level comments and expand those reporting replies. Every delivered parent or reply counts toward maxItems.",
    ).optional(),
    shareUrls: z.array(z.string()).describe(
        "Paste up to 50 WeChat video share links (weixin.qq.com/sph/...). When filled in, only public previews run. $0.01 per delivered card. Search inputs and the provider proxy are ignored.",
    ).optional(),
    searchKeywords: z.array(z.string()).describe(
        "Keywords to search WeChat Channels videos for. Each keyword is searched independently. Chinese keywords return the most results.",
    ).optional(),
    searchType: z.enum(["comprehensive", "latest", "both"]).describe(
        "How to rank video-search results. 'comprehensive' = relevance; 'latest' = newest first; 'both' = run both and merge.",
    ).optional(),
    userKeywords: z.array(z.string()).describe(
        "Keywords to search WeChat accounts for. Returns matching accounts with name, description and avatar. A delivered account costs $0.01.",
    ).optional(),
    videoIds: z.array(z.string()).describe(
        "WeChat Channels video numeric ids (preferred, e.g. '14941130915890399732') or exportIds ('export/UzFf...', they expire) to fetch full detail: engagement counts, region, and the download-ready media URL + decode key. Use a numeric objectId or the exportId from video search. A delivered detail cost...",
    ).optional(),
    maxItems: z.number().int().min(1).max(100000).describe(
        "Maximum total number of items to scrape across all modes.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Optional. Route the upstream API calls through an Apify Proxy to vary the source IP. Usually not needed.",
    ).optional(),
});
