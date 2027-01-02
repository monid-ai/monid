import { z } from "zod";

/**
 * ethereal_wool/weibo-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/ethereal_wool~weibo-scraper/builds/default →
 * actorDefinition.input) on 2026-12-16 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zWeiboScraperBody = z.object({
    profileUrls: z.array(z.string()).describe(
        "Profile links, handles, nicknames or numeric user IDs. Selects account export. Up to 50 accounts.",
    ).optional(),
    includeProfile: z.boolean().describe(
        "Deliver one public profile for each resolved account.",
    ).optional(),
    includePosts: z.boolean().describe(
        "Export matching public posts written by each account.",
    ).optional(),
    maxPostsPerUser: z.number().int().min(0).max(5000).describe(
        "Maximum matching posts per account. Zero allows up to 5,000.",
    ).optional(),
    maxFollowersPerUser: z.number().int().min(0).max(5000).describe(
        "Export publicly visible followers. Zero skips this list.",
    ).optional(),
    maxFollowingPerUser: z.number().int().min(0).max(5000).describe(
        "Export publicly visible accounts followed by this account. Zero skips this list.",
    ).optional(),
    startDate: z.string().describe(
        "Inclusive China date (YYYY-MM-DD) or a relative period such as 7 days.",
    ).optional(),
    endDate: z.string().describe(
        "Inclusive China date (YYYY-MM-DD) or a relative period such as 1 day.",
    ).optional(),
    contentType: z.enum(["all", "pictures", "videos"]).describe(
        "Select all posts, posts with pictures or posts containing videos.",
    ).optional(),
    onlyNewPosts: z.boolean().describe(
        "Remember post IDs across incremental runs in your account. Profile and connection rows are independent.",
    ).optional(),
    postUrls: z.array(z.string()).describe(
        "Desktop Weibo permalinks, mobile links or numeric post IDs. This input selects the thread exporter and takes precedence over content modes.",
    ).optional(),
    includeReplies: z.boolean().describe(
        "Deliver replies as separate billable records with their root comment ID.",
    ).optional(),
    maxRepliesPerComment: z.number().int().min(0).max(200).describe(
        "Maximum separately delivered replies per top-level comment.",
    ).optional(),
    maxSourceRequests: z.number().int().min(1).describe(
        "Optional run-wide cap on metered API attempts including retries.",
    ).optional(),
    searchKeywords: z.array(z.string()).describe(
        "Keywords to search Weibo posts for. Each keyword is searched and paginated independently. Chinese keywords return the most results.",
    ).optional(),
    userIds: z.array(z.string()).describe(
        "Weibo user IDs (numeric uid, e.g. 6048496695) whose posted timeline you want to scrape.",
    ).optional(),
    postIds: z.array(z.string()).describe(
        "Weibo post IDs (numeric mid, e.g. 5305452082759612) to fetch comments for. One dataset item is pushed per comment.",
    ).optional(),
    includeHotSearch: z.boolean().describe(
        "Also scrape the current Weibo hot-search ranking (top ~50 trending topics). One dataset item is pushed per trend.",
    ).optional(),
    maxItems: z.number().int().min(1).max(100000).describe(
        "Run-wide row cap. Defaults to 50 in content modes. With postUrls, the per-post and reply limits apply up to 100000 rows.",
    ).optional(),
    maxCommentsPerPost: z.number().int().min(0).describe(
        "Top-level comments per post. With postUrls the default is 100, and 0 follows available pages. Legacy postIds defaults to 50.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Optional. Route the upstream API calls through an Apify Proxy to vary the source IP. Usually not needed.",
    ).optional(),
    keywords: z.array(z.string()).describe(
        "Sample distinct posts from each search term.",
    ).optional(),
    maxResultsPerKeyword: z.number().int().min(1).max(10000).describe(
        "Cap the number of posts delivered per search term.",
    ).optional(),
    sortBy: z.enum(["comprehensive", "realtime"]).describe(
        "Select comprehensive or real-time results.",
    ).optional(),
    originalOnly: z.boolean().describe("Exclude reposts.").optional(),
    excludePromoted: z.boolean().describe(
        "Skip source-marked promotional posts.",
    ).optional(),
});
