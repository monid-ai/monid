import { z } from "zod";

/**
 * ethereal_wool/bilibili-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/ethereal_wool~bilibili-scraper/builds/default →
 * actorDefinition.input) on 2026-12-16 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zBilibiliScraperBody = z.object({
    mode: z.enum([
        "legacy",
        "video_detail",
        "popular",
        "comments",
        "search",
        "user_videos",
    ]).describe(
        "Select a video mode or use the original search, comment and danmaku inputs.",
    ).optional(),
    keywords: z.array(z.string()).describe(
        "One or more terms for search mode. searchKeywords is also accepted.",
    ).optional(),
    sortOrder: z.enum(["relevance", "views", "newest", "favorites", "danmaku"])
        .describe(
            "Search ranking or ordering of a creator’s uploads. Danmaku ordering is available for search.",
        ).optional(),
    durationFilter: z.enum(["any", "short", "medium", "long", "verylong"])
        .describe("Filter listing videos at 10, 30 and 60 minute boundaries.")
        .optional(),
    pubtimeBegin: z.string().describe(
        "Inclusive date, YYYY-MM-DD, in China Standard Time.",
    ).optional(),
    pubtimeEnd: z.string().describe(
        "Inclusive date, YYYY-MM-DD, in China Standard Time.",
    ).optional(),
    maxResults: z.number().int().min(0).max(100000).describe(
        "Per keyword/creator, or total for popular and detail modes. Zero continues until the available data, page or run budget limit.",
    ).optional(),
    maxComments: z.number().int().min(0).max(100000).describe(
        "In comments mode, collect at most this many visible top-level comments per video. Zero uses all available pages.",
    ).optional(),
    maxSourcePages: z.number().int().min(1).max(200).describe(
        "Maximum pages read per query, video discussion, creator or popular feed.",
    ).optional(),
    creatorProfileDetail: z.enum(["none", "subset", "full"]).describe(
        "In video detail mode, include basic creator metrics or also include the full available profile.",
    ).optional(),
    includeTags: z.boolean().describe(
        "Attach to each video detail row when available.",
    ).optional(),
    includeRelated: z.boolean().describe(
        "Attach to each video detail row when available.",
    ).optional(),
    includeHotComments: z.boolean().describe(
        "Attach to each video detail row when available.",
    ).optional(),
    videoUrls: z.array(z.string()).describe(
        "Use in video_detail or comments mode. Under original inputs, videoUrls collects danmaku.",
    ).optional(),
    maxDanmaku: z.number().int().min(0).describe(
        "Maximum number across parts of each video. Zero or omitted returns the available comments.",
    ).optional(),
    startSec: z.number().int().min(0).describe(
        "Include comments at or after this offset in each part.",
    ).optional(),
    endSec: z.number().int().min(0).describe(
        "Include comments at or before this offset. Zero or omitted means the end.",
    ).optional(),
    searchKeywords: z.array(z.string()).describe(
        "Keywords to search Bilibili videos for. Each keyword is searched and paginated independently. Chinese keywords return the most results.",
    ).optional(),
    searchOrder: z.enum(["comprehensive", "pubdate", "click", "dm", "stow"])
        .describe("How to sort keyword-search results.").optional(),
    userIds: z.array(z.string()).describe(
        "Bilibili creator UIDs (the numeric mid from a space.bilibili.com/ URL) whose uploaded videos to scrape.",
    ).optional(),
    bvIds: z.array(z.string()).describe(
        "Bilibili video BV IDs (e.g. BV1rpWjevEip). The Actor scrapes top-level comments for each.",
    ).optional(),
    cids: z.array(z.string()).describe(
        "Bilibili video segment CIDs. The Actor scrapes danmaku (bullet-chat) for each. A video's cid is available on its detail/parts data.",
    ).optional(),
    maxItems: z.number().int().min(1).max(100000).describe(
        "Optional total cap. Search and legacy modes default to 50. In videoUrls mode the per-video limits apply unless this cap is set.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Optional. Route the upstream API calls through an Apify Proxy to vary the source IP. Usually not needed.",
    ).optional(),
});
