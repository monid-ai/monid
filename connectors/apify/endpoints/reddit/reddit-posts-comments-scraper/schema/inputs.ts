import { z } from "zod";

/**
 * khadinakbar/reddit-posts-comments-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~reddit-posts-comments-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zRedditPostsCommentsScraperBody = z.object({
    subredditUrls: z.array(z.any()).describe(
        "Use this field when the user provides specific subreddit names or URLs to scrape posts from. Accepts full URLs (e.g., 'https://reddit.com/r/MachineLearning') or shorthand names (e.g., 'r/MachineLearning' or just 'MachineLearning'). Can be a list of multiple subreddits. Do NOT use this when the us...",
    ).optional(),
    searchQuery: z.string().describe(
        "Use this field when the user provides a keyword, topic, or phrase to search across all of Reddit (not a specific subreddit). To scope the search to one subreddit, also set the withinSubreddit field. Do NOT use this when the user provides a specific subreddit URL or name — use subredditUrls for th...",
    ).optional(),
    withinSubreddit: z.string().describe(
        "Optional. When set alongside searchQuery, restricts the search to a single subreddit instead of searching all of Reddit. Accepts a subreddit name with or without the r/ prefix (e.g., 'r/MachineLearning' or 'MachineLearning'). Example triggers: 'search r/Python for pandas tips', 'find posts about ...",
    ).optional(),
    postUrls: z.array(z.any()).describe(
        "Use this field when the user provides direct links to specific Reddit posts and wants to extract the post content plus all comments. Example triggers: 'get all comments from this post: reddit.com/r/.../comments/...', 'scrape this Reddit thread', 'extract the discussion from this specific Reddit U...",
    ).optional(),
    maxPosts: z.number().int().min(1).max(10000).describe(
        "Most posts to return, from 1 to 10000 (default 25). Each post is one result. For several sources the cap is shared across them. Lower it for a quick sample.",
    ).optional(),
    maxCommentsPerPost: z.number().int().min(0).max(500).describe(
        'Most comments per post, from 0 to 500 (default 25). Each comment is one result. Long threads are read page by page, including collapsed "load more" replies, until this number is reached. 0 returns posts only.',
    ).optional(),
    commentDepthLimit: z.number().int().min(0).max(50).describe(
        "Deepest reply level to keep, from 0 to 50 (default 10). 0 keeps top-level comments only; 1 adds direct replies, and so on.",
    ).optional(),
    postDateLimit: z.string().describe(
        "Optional. If set, skips any post created before this date. Use ISO 8601 format: 'YYYY-MM-DD' or full datetime 'YYYY-MM-DDTHH:MM:SSZ'. Example: '2025-01-01' to only get posts from 2025 onward. Works with all scrape modes (subreddit, search, post URLs). Example triggers: 'only posts from this year'...",
    ).optional(),
    includeComments: z.boolean().describe(
        'Fetch the comment threads of every post (up to "Max comments per post"). Posts with 0 comments cost no extra data call. Turn off for posts only.',
    ).optional(),
    includeSubredditAnalytics: z.boolean().describe(
        "When enabled, fetches subreddit metadata (subscriber count, active users, description, rules) for each subreddit. One analytics record per subreddit. Disable if you only need post data.",
    ).optional(),
    sortBy: z.enum(["hot", "new", "top", "rising", "comments", "relevance"])
        .describe(
            "How to sort posts when scraping a subreddit. Use 'hot' for trending posts, 'new' for latest posts, 'top' for highly scored posts (use with timeFilter), 'rising' for gaining traction, 'comments' for heavily discussed posts, 'relevance' for search results.",
        ).optional(),
    timeFilter: z.enum(["hour", "day", "week", "month", "year", "all"])
        .describe(
            "Time window for filtering posts when sortBy is 'top' or when searching. Use 'hour' for posts from the last hour, 'day' for today, 'week', 'month', 'year', or 'all' for all time. Ignored for 'hot', 'new', 'rising', and 'comments' sorts.",
        ).optional(),
    includeNsfw: z.boolean().describe(
        "When enabled, includes posts marked as NSFW (Not Safe For Work) in the results. Disabled by default to keep results suitable for business use cases.",
    ).optional(),
    urls: z.array(z.string()).describe(
        "Optional. One list for any Reddit links: subreddit URLs, post or comment URLs, and search URLs (reddit.com/search?q=...). Each link is routed automatically. Use this when you have a mixed list; the specific fields below also work.",
    ).optional(),
    searchQueries: z.array(z.string()).describe(
        "Optional. Several keyword searches in one run, one per line (brand names, competitors, topics). Combined with the single search field. Results are de-duplicated across searches.",
    ).optional(),
    postedAfter: z.string().describe(
        "Optional. Skips posts created before this date. ISO format 'YYYY-MM-DD' or full datetime. Replaces the older 'Ignore posts older than' field, which still works.",
    ).optional(),
    postedBefore: z.string().describe(
        "Optional. Skips posts created at or after this date. ISO format 'YYYY-MM-DD'. Use with Only posts after to get an exact window.",
    ).optional(),
    maxPostAgeHours: z.number().int().min(0).max(87600).describe(
        "Keep only posts from the last N hours, from 0 to 87600 (10 years). For example 24 keeps the last day. 0 means no age limit.",
    ).optional(),
    keywordFilter: z.array(z.string()).describe(
        "Optional. Keep a post only if its title or text contains at least one of these words (case-insensitive). Filtered posts are skipped before comments are fetched, so they cost nothing.",
    ).optional(),
    keywordMode: z.enum(["any", "titleonly"]).describe(
        "'any' searches title and text; 'titleonly' searches the title only.",
    ).optional(),
    minScore: z.number().int().min(-100000).max(10000000).describe(
        "Skip posts with a lower net score (upvotes minus downvotes), from -100000 to 10000000. 0 keeps everything.",
    ).optional(),
    minComments: z.number().int().min(0).max(10000000).describe(
        "Skip posts with fewer comments than this, from 0 to 10000000. Useful for finding active discussions. 0 keeps everything.",
    ).optional(),
    flairFilter: z.array(z.string()).describe(
        "Optional. Keep only posts whose flair contains one of these words (for example 'Discussion', 'Question').",
    ).optional(),
    commentSort: z.enum(["best", "top", "new", "old"]).describe(
        "Order of the top-level comments kept per post: 'best' (Reddit default), 'top' (highest score), 'new' or 'old'.",
    ).optional(),
    commentUrls: z.array(z.string()).describe(
        "Optional. Links to single Reddit comments. Each returns that comment with its parent post and the replies under it.",
    ).optional(),
    sortOrders: z.array(
        z.enum(["hot", "new", "top", "rising", "comments", "relevance"]),
    ).describe(
        'Optional. Read each subreddit or search in several orders in one run (for example hot and top); repeats are removed. Overrides "Sort by" when set.',
    ).optional(),
    excludeKeywords: z.array(z.string()).describe(
        "Optional. Skip posts and comments that contain any of these words (case does not matter). Skipped rows are not charged.",
    ).optional(),
    excludeAuthors: z.array(z.string()).describe(
        "Optional. Skip posts and comments by these usernames, with or without u/ (for example AutoModerator). Skipped rows are not charged.",
    ).optional(),
    strictSearch: z.boolean().describe(
        "Keep a search result only when every word of your search appears in its title or text. Reddit search also returns loose matches.",
    ).optional(),
    skipModeratorPosts: z.boolean().describe(
        "Skip pinned posts and posts made as a moderator or admin (rules, weekly threads, announcements).",
    ).optional(),
    postTypes: z.array(z.enum(["text", "link", "image", "video"])).describe(
        "Optional. Keep only these post types: text, link, image or video. Empty keeps all.",
    ).optional(),
    commentsAfter: z.string().describe(
        "Optional. Keep only comments posted on or after this date, ISO format YYYY-MM-DD.",
    ).optional(),
    commentsBefore: z.string().describe(
        "Optional. Keep only comments posted before this date, ISO format YYYY-MM-DD.",
    ).optional(),
    onlyNew: z.boolean().describe(
        "For scheduled runs: return only posts and comments that earlier runs with the same monitor name did not return. Rows already sent are skipped and not charged.",
    ).optional(),
    monitorName: z.string().describe(
        'Optional. Name for the memory used by "Only new rows", up to 40 letters, numbers and dashes (for example brand-mentions). Use one name per schedule.',
    ).optional(),
    outputFormat: z.enum(["rows", "threads"]).describe(
        '"rows" saves every post and comment as its own row. "threads" saves one row per post with its comments nested inside (handy for AI tools); each nested comment still counts as one result.',
    ).optional(),
    notifyUrl: z.string().describe(
        "Optional. An https:// address that receives a short JSON message (run id, outcome, rows, dataset link) when the run ends.",
    ).optional(),
    feedback: z.string().describe(
        "Optional. Say what you needed and did not get (a missing field, filter or wrong result). It is saved in the run summary and read by the maintainer. Does not change the results.",
    ).optional(),
    enableAiAnalysis: z.boolean().describe(
        "Optional separate paid add-on (paid Apify plans only). Off by default so standard Reddit scraping pricing stays unchanged. When enabled, analyzes each eligible post and comment for sentiment, sentiment score (-1 to 1), intent, emotion, category, entities, and relevance score. Separate event price...",
    ).optional(),
    customLabels: z.array(z.any()).describe(
        'Optional list of up to 10 custom labels to evaluate on each analyzed item (implies AI analysis on paid Apify plans). Each entry can be a string like "buying_intent: Is the user looking to buy?" or an object with "name" and "description". Separate event price per label per analyzed item: $0.0002 o...',
    ).optional(),
    aiMaxItems: z.number().int().min(1).max(1000).describe(
        "Hard cap on how many eligible posts and comments may be analyzed with AI in one run, from 1 to 1000 (default 100). Helps control optional AI add-on spend independently of maxPosts and maxCommentsPerPost.",
    ).optional(),
});
