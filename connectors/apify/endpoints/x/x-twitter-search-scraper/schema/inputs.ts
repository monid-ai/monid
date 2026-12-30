import { z } from "zod";

/**
 * khadinakbar/x-twitter-search-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~x-twitter-search-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zXTwitterSearchScraperBody = z.object({
    queries: z.array(z.string()).describe(
        "X/Twitter search queries, hashtags, usernames, or advanced operators. Examples: ai agents, #buildinpublic, from:openai min_faves:100, (marketing OR sales) lang:en. Leave empty only if you use the replies or followers options below.",
    ).optional(),
    searchType: z.enum(["Top", "Latest", "Photos", "Media"]).describe(
        "Which X search tab to scrape. Top and Latest return posts. Photos and Media return posts with pictures or video.",
    ).optional(),
    sinceDate: z.string().describe(
        "Only tweets posted on or after 00:00 UTC of this date, written YYYY-MM-DD. Leave empty for no start limit. If your query already contains since:, the query wins.",
    ).optional(),
    untilDate: z.string().describe(
        "Only tweets posted before 00:00 UTC of this date (the date itself is not included), written YYYY-MM-DD. Must not be earlier than the From date. If your query already contains until:, the query wins.",
    ).optional(),
    language: z.string().describe(
        "Two-letter language code such as en, es, ja, pt, de. Only tweets in that language are returned. Leave empty for all languages. If your query already contains lang:, the query wins.",
    ).optional(),
    minLikes: z.number().int().min(0).max(10000000).describe(
        "Only posts with at least this many likes, from 0 to 10000000. 0 or empty means no minimum.",
    ).optional(),
    minRetweets: z.number().int().min(0).max(10000000).describe(
        "Only posts with at least this many reposts (retweets), from 0 to 10000000. 0 or empty means no minimum.",
    ).optional(),
    minReplies: z.number().int().min(0).max(10000000).describe(
        "Only posts with at least this many replies, from 0 to 10000000. 0 or empty means no minimum.",
    ).optional(),
    verifiedOnly: z.boolean().describe(
        "Only posts from verified accounts. Same as adding filter:blue_verified to the search.",
    ).optional(),
    onlyImages: z.boolean().describe("Same as adding filter:images.")
        .optional(),
    onlyVideos: z.boolean().describe("Same as adding filter:videos.")
        .optional(),
    onlyQuotes: z.boolean().describe("Same as adding filter:quote.")
        .optional(),
    excludeReplies: z.boolean().describe("Same as adding -filter:replies.")
        .optional(),
    excludeRetweets: z.boolean().describe(
        "Same as adding -filter:nativeretweets.",
    ).optional(),
    nearPlace: z.string().describe(
        "A place name such as London or Austin, TX. Posts tagged near it.",
    ).optional(),
    withinRadius: z.string().describe(
        'Used with "Near this place": for example 15mi or 25km.',
    ).optional(),
    fromUsers: z.array(z.string()).describe(
        "Only posts written by these usernames (no @).",
    ).optional(),
    toUsers: z.array(z.string()).describe(
        "Only posts sent to these usernames.",
    ).optional(),
    mentioningUsers: z.array(z.string()).describe(
        "Only posts that mention these usernames.",
    ).optional(),
    exactPhrase: z.string().describe(
        "Only posts containing this exact phrase, for example open source model. Plain words, up to 100 characters, no quote marks.",
    ).optional(),
    anyWords: z.array(z.string()).describe(
        "Posts containing at least one of these words or short phrases (up to 20).",
    ).optional(),
    excludeWords: z.array(z.string()).describe(
        "Skip posts containing any of these words or short phrases (up to 20).",
    ).optional(),
    hashtags: z.array(z.string()).describe(
        "Posts with any of these hashtags, with or without the # sign (up to 20).",
    ).optional(),
    onlyLinks: z.boolean().describe("Same as adding filter:links.")
        .optional(),
    excludeLinks: z.boolean().describe("Same as adding -filter:links.")
        .optional(),
    onlyNews: z.boolean().describe("Same as adding filter:news.").optional(),
    onlyReplies: z.boolean().describe("Same as adding filter:replies.")
        .optional(),
    excludeQuotes: z.boolean().describe("Same as adding -filter:quote.")
        .optional(),
    onlyNativeVideo: z.boolean().describe(
        "Same as adding filter:native_video (video uploaded to X itself).",
    ).optional(),
    onlySpaces: z.boolean().describe("Same as adding filter:spaces.")
        .optional(),
    safeOnly: z.boolean().describe(
        "Same as adding filter:safe (leaves out posts marked sensitive).",
    ).optional(),
    linkDomain: z.string().describe(
        "Only posts linking to this website, for example nytimes.com. Same as adding url:.",
    ).optional(),
    conversationId: z.string().describe(
        "Only posts in the reply thread of this post. Same as adding conversation_id:.",
    ).optional(),
    geocode: z.string().describe(
        "Posts tagged within a radius of a point, written latitude,longitude,radius, for example 51.5072,-0.1276,10km.",
    ).optional(),
    withinTime: z.string().describe(
        "Only posts from the last 30m, 2h or 7d (minutes, hours or days). Same as adding within_time:.",
    ).optional(),
    minAuthorFollowers: z.number().int().min(0).max(1000000000).describe(
        "Keep only rows whose author has at least this many followers, from 0 to 1000000000. 0 means no minimum. Skipped rows are never charged. Works on every tab.",
    ).optional(),
    maxAuthorFollowers: z.number().int().min(0).max(1000000000).describe(
        "Keep only rows whose author has at most this many followers, from 0 to 1000000000. 0 means no maximum. Useful to find small creators.",
    ).optional(),
    authorVerifiedOnly: z.boolean().describe(
        "Keep only rows whose author is verified. Works on every tab. Skipped rows are never charged.",
    ).optional(),
    tweetUrls: z.array(z.string()).describe(
        "X post links or post IDs (up to 1000). Each post is saved as one result with its full numbers.",
    ).optional(),
    listUrls: z.array(z.string()).describe(
        "X list links such as https://x.com/i/lists/1585430245762441216 (up to 50). Saves the latest posts of each list.",
    ).optional(),
    communityUrls: z.array(z.string()).describe(
        "X Community links such as https://x.com/i/communities/1493446837214187523 (up to 50). Saves the latest posts of each community. Off when empty.",
    ).optional(),
    retweetersOfTweetUrls: z.array(z.string()).describe(
        "Post links or IDs (up to 50). Saves the accounts that reposted each post. Off when empty.",
    ).optional(),
    quotesOfTweetUrls: z.array(z.string()).describe(
        "Post links or IDs (up to 50). Saves the posts that quote each post. Off when empty.",
    ).optional(),
    accountHandles: z.array(z.string()).describe(
        "Usernames, no @ needed (up to 50). Saves one full profile row per account: bio, followers, following, verified, joined date. Off when empty.",
    ).optional(),
    maxResults: z.number().int().min(1).max(50000).describe(
        "Maximum rows to save across all searches and lookups, from 1 to 50,000. Big requests walk back in time automatically and, with a start and end date, run date windows side by side. Very large runs may need a longer run time limit. This is also the hard cap for billable results. Free Apify plan run...",
    ).optional(),
    maxPagesPerQuery: z.number().int().min(1).max(5000).describe(
        "Optional, from 1 to 5000. Limit pages fetched per search (about 20 results per page). Leave EMPTY to follow Maximum results automatically.",
    ).optional(),
    startCursor: z.string().describe(
        "Optional provider cursor from a previous run. Use this only when continuing one query/search type from RUN_SUMMARY.nextCursors.",
    ).optional(),
    includeReplies: z.boolean().describe(
        'For every post found that has replies, also save its replies. Each reply is a separate paid result ("reply"). Off by default. Counts toward "Maximum extra rows".',
    ).optional(),
    maxRepliesPerTweet: z.number().int().min(1).max(1000).describe(
        "Cap on replies saved for each post, from 1 to 1000.",
    ).optional(),
    replyTweetUrls: z.array(z.string()).describe(
        "Post links or IDs. Their replies are saved (extra charge per reply), even with no search words.",
    ).optional(),
    followerHandles: z.array(z.string()).describe(
        'Usernames (no @). Each follower or followed account is a separate paid result ("follower").',
    ).optional(),
    followDirection: z.enum(["followers", "following", "both"]).describe(
        "Which list to collect for the accounts above.",
    ).optional(),
    maxFollowersPerHandle: z.number().int().min(1).max(50000).describe(
        "Cap per username and list, from 1 to 50000.",
    ).optional(),
    maxExtraRows: z.number().int().min(1).max(50000).describe(
        "Hard cap on replies + followers saved in one run, from 1 to 50000.",
    ).optional(),
    includeRaw: z.boolean().describe(
        "Attach the raw provider item to each dataset record for debugging field drift. Leave disabled for smaller production datasets.",
    ).optional(),
    dedupeResults: z.boolean().describe(
        "Skip duplicate tweet/account/list records across pages and queries.",
    ).optional(),
    outputFields: z.array(z.string()).describe(
        "Optional field picker. Leave empty for all fields. Example: text, likeCount, authorUsername, tweetUrl. recordType, position, searchQuery, searchType, provider and scrapedAt are always kept.",
    ).optional(),
    includeEmbedHtml: z.boolean().describe(
        "Add embedHtml: the standard X embed code for each post, ready to paste into a web page.",
    ).optional(),
});
