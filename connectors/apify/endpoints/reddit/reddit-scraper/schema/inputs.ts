import { z } from "zod";

/**
 * apify/reddit-scraper — actor input schema, transcribed from the actor's
 * PUBLISHED input schema (GET /v2/acts/apify~reddit-scraper/builds/default →
 * actorDefinition.input, build 0.0.27) on 2026-12-22. Every knob the actor
 * publishes is mirrored here as-is; which knobs a caller may combine is the
 * BINDING's decision (endpoint.ts).
 */
export const zRedditScraperBody = z.object({
    scrapeMode: z.enum(["posts", "comments", "communities", "users"]).describe(
        "What to scrape. Each mode returns, and bills, its own kind of item.",
    ),
    startUrls: z.array(z.object({ url: z.string() })).describe(
        "Reddit URLs to scrape.",
    ).optional(),
    includeNsfw: z.boolean().describe(
        "Include NSFW content. Off by default. Reddit search never returns " +
            "NSFW results, even with this on.",
    ).optional(),
    communityNames: z.array(z.string()).describe(
        "Communities to scrape, e.g. `python` or `r/webdev`.",
    ).optional(),
    communityQueries: z.array(z.string()).describe(
        "Search terms run inside each of the communityNames.",
    ).optional(),
    communitySort: z.enum(["hot", "new", "top", "rising", "controversial"])
        .describe("Sort order for community posts. Default hot.").optional(),
    communityTimeFilter: z.enum([
        "hour",
        "day",
        "week",
        "month",
        "year",
        "all",
    ]).describe(
        "Time window for community posts. Applies to the top and " +
            "controversial sorts only. Default all.",
    ).optional(),
    maxPostsPerCommunity: z.number().int().min(1).describe(
        "Maximum posts per community, applied to each communityQueries term " +
            "separately. In comments mode it caps the posts whose comments " +
            "are scraped.",
    ).optional(),
    includeCommunityRules: z.boolean().describe(
        "Also return each community's rules, billed at the higher " +
            "community-with-rules rate. Off by default.",
    ).optional(),
    commentSort: z.enum([
        "confidence",
        "top",
        "new",
        "controversial",
        "old",
        "qa",
    ]).describe("Sort order for comments. Default confidence.").optional(),
    maxCommentDepth: z.number().int().min(0).describe(
        "Maximum reply nesting depth; 0 returns top-level comments only.",
    ).optional(),
    maxCommentsPerPost: z.number().int().min(1).describe(
        "Maximum comments per post.",
    ).optional(),
    includeCommentReplies: z.boolean().describe(
        "For a comment permalink, also return that comment's reply thread.",
    ).optional(),
    usernames: z.array(z.string()).describe(
        "Reddit users to scrape, e.g. `spez` or `u/AutoModerator`.",
    ).optional(),
    userSort: z.enum(["hot", "new", "top", "controversial"]).describe(
        "Sort order for a user's posts. Default new.",
    ).optional(),
    userTimeFilter: z.enum(["hour", "day", "week", "month", "year", "all"])
        .describe(
            "Time window for a user's posts. Applies to the top and " +
                "controversial sorts only. Default all.",
        ).optional(),
    maxPostsPerUser: z.number().int().min(1).describe(
        "Maximum posts per user.",
    ).optional(),
    maxCommentsPerUser: z.number().int().min(1).describe(
        "Maximum comments per user.",
    ).optional(),
    searchQueries: z.array(z.string()).describe(
        "Reddit search terms.",
    ).optional(),
    searchSort: z.enum(["relevance", "hot", "top", "new", "comments"])
        .describe("Sort order for post and user search. Default relevance.")
        .optional(),
    searchTimeFilter: z.enum(["hour", "day", "week", "month", "year", "all"])
        .describe("Time window for post search. Default all.").optional(),
    maxSearchResultsPerQuery: z.number().int().min(1).describe(
        "Maximum results per search term. Reddit lists only the first " +
            "matching communities or users, so a high value may not be reached.",
    ).optional(),
});

/** A Reddit post or comment permalink. A `pattern`, because a cross-field or
 *  `.refine` rule does not survive compilation. Community, user and search
 *  URLs are refused: nothing in such a URL says which limit bounds it. */
export const zRedditPostUrl = z.object({
    url: z.string().regex(
        /^https?:\/\/(?:[a-z]+\.)?reddit\.com\/(?:(?:r|u|user)\/[A-Za-z0-9_-]+\/)?comments\/[A-Za-z0-9]+(?:[/?#]\S*)?$/,
    ).describe(
        "Post or comment permalink, e.g. " +
            "https://www.reddit.com/r/python/comments/1abc23/title/",
    ),
}).strict();
