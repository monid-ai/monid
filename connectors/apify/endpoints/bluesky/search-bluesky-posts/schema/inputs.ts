import { z } from "zod";

/**
 * khadinakbar/search-bluesky-posts — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~search-bluesky-posts/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zSearchBlueskyPostsBody = z.object({
    searchQuery: z.string().describe(
        "Use this when you need posts matching text, a phrase, or supported Lucene-style syntax. Enter a focused query such as 'open source' or '\"climate change\"', up to 500 characters. Needed unless you fill searchQueries. This is not a profile handle or Bluesky post URL. If you only want feeds, threads,...",
    ).optional(),
    searchQueries: z.array(z.string()).describe(
        "Use this to run several searches in one run, for example your brand plus two competitors. Each phrase gets its own search with the same filters and up to maxResults posts; duplicates across queries are saved once. Up to 20 phrases. Leave empty to run only searchQuery.",
    ).optional(),
    exactPhrase: z.string().describe(
        "Use this when posts must contain a word-for-word phrase, for example a brand name or slogan. Enter up to 200 characters without double quotes. Posts without the phrase are dropped and not charged. Can be used alone, without a search query. Defaults to no phrase filter.",
    ).optional(),
    excludeWords: z.array(z.string()).describe(
        "Use this to leave out noisy posts, for example giveaway or spam. Enter up to 20 single words (no spaces, no minus sign). Posts containing any of them are dropped and not charged. Defaults to none.",
    ).optional(),
    sort: z.enum(["latest", "top"]).describe(
        "Use this when choosing how Bluesky orders matching posts. 'latest' returns newest posts first and can go past 100 posts. 'top' returns relevance-ranked posts and stops at 100 per query. Defaults to 'latest'.",
    ).optional(),
    maxResults: z.number().int().min(1).max(1000).describe(
        "Use this to bound dataset size and charges. Enter a whole number from 1 to 1000. 'latest' order can return up to 1000 posts per query; 'top' order stops at 100. Posts skipped by your filters are not charged. Defaults to 100; the Console prefill is 5.",
    ).optional(),
    since: z.string().describe(
        "Use this when restricting results to posts indexed at or after a date. Enter YYYY-MM-DD or an ISO 8601 timestamp, such as '2026-07-01'. Defaults to no lower date bound. This filter uses Bluesky search time and may differ from the post's createdAt value.",
    ).optional(),
    until: z.string().describe(
        "Use this when restricting results to posts before a date. Enter YYYY-MM-DD or an ISO 8601 timestamp, such as '2026-07-15'. Defaults to no upper date bound and is exclusive. This must be later than Posts since.",
    ).optional(),
    lang: z.string().describe(
        "Use this when you need posts tagged with one language. Enter a BCP 47 tag such as 'en', 'ja', or 'pt-BR'. Defaults to all languages. This is not a country or proxy location.",
    ).optional(),
    author: z.string().describe(
        "Use this when limiting search to posts from one public Bluesky account. Enter a handle or DID such as 'jay.bsky.team'; a leading @ is accepted. Defaults to any author. This does not scrape a user's full feed or profile.",
    ).optional(),
    mentions: z.string().describe(
        "Use this when finding posts that mention one Bluesky account through a rich-text mention facet. Enter a handle or DID such as 'bsky.app'; a leading @ is accepted. Defaults to any mention. Plain text that only resembles a handle may not match.",
    ).optional(),
    domain: z.string().describe(
        "Use this when finding posts whose facets or embeds link to a hostname. Enter a domain such as 'github.com'; a full https URL is normalized to its hostname. Defaults to any linked domain. This is not a keyword search within page contents.",
    ).optional(),
    url: z.string().describe(
        "Use this when finding posts that link to one absolute web URL. Enter an http or https URL such as 'https://example.com/report'. Defaults to any linked URL. This is not the URL of a Bluesky post to fetch directly.",
    ).optional(),
    tags: z.array(z.string()).describe(
        "Use this when posts must contain specific hashtags. Enter up to 10 tags without #, such as ['ai', 'opensource']; multiple tags use AND matching. Defaults to no hashtag filter. These are structured hashtag facets, not free-text keywords.",
    ).optional(),
    includeReplies: z.boolean().describe(
        "Use this when deciding whether reply posts may appear in the dataset. Set false to drop posts containing Bluesky reply metadata after search. Defaults to true. This does not fetch complete reply threads.",
    ).optional(),
    minLikes: z.number().int().min(0).describe(
        "Use this to keep only posts with at least this many likes. Enter a whole number, such as 10. Defaults to 0 (no minimum). Skipped posts are not charged and do not count toward Maximum posts.",
    ).optional(),
    minReposts: z.number().int().min(0).describe(
        "Use this to keep only posts with at least this many reposts. Enter a whole number, such as 3. Defaults to 0 (no minimum). Skipped posts are not charged.",
    ).optional(),
    minReplies: z.number().int().min(0).describe(
        "Use this to keep only posts with at least this many replies. Enter a whole number, such as 2. Defaults to 0 (no minimum). Skipped posts are not charged.",
    ).optional(),
    onlyNewSinceLastRun: z.boolean().describe(
        "Use this for scheduled monitoring. When on, each query remembers the newest post it delivered and returns only newer posts next time. Needs 'latest' order. The first run returns everything up to Maximum posts. Defaults to off.",
    ).optional(),
    monitoringStoreName: z.string().describe(
        "Use this only with 'Only posts new since the last run' when you want separate memories, for example one per client. Enter 3-63 letters, digits or hyphens. Defaults to 'bluesky-post-search-monitor'. Each distinct query and filter set is remembered separately inside it.",
    ).optional(),
    includeAuthorProfile: z.boolean().describe(
        "Use this to get follower count, following count, post count, bio, join date and verified status for each post's author, in the same row. One free profile lookup per 25 authors, no extra charge. If a lookup fails the post is still saved and authorProfile says 'unavailable'. Defaults to off.",
    ).optional(),
    authorHandles: z.array(z.string()).describe(
        "Use this to read the posts of specific accounts, newest first. Enter handles or DIDs such as 'jay.bsky.team' (up to 50). Each post is one 'post-scraped' charge, up to 'Maximum posts per query' per account. Leave empty to skip. If you only want feeds, clear the search query above.",
    ).optional(),
    authorFeedFilter: z.enum([
        "posts_with_replies",
        "posts_no_replies",
        "posts_with_media",
        "posts_and_author_threads",
        "posts_with_video",
    ]).describe(
        "Use this with author feeds. 'posts_with_replies' returns everything; 'posts_no_replies' skips replies; 'posts_with_media' and 'posts_with_video' keep only media posts; 'posts_and_author_threads' keeps posts plus the author's own threads. Defaults to posts_with_replies.",
    ).optional(),
    postUrls: z.array(z.string()).describe(
        "Use this to read one post and, if you switch on replies below, its reply tree. Enter bsky.app post links or at:// post addresses. Each returned post is one 'post-scraped' charge. Leave empty to skip.",
    ).optional(),
    includeThreadReplies: z.boolean().describe(
        "Use this with post links to also return the replies under each post. Off returns only the post itself. Defaults to off.",
    ).optional(),
    threadDepth: z.number().int().min(1).max(20).describe(
        "Use this with 'Include replies'. How many reply levels to read: 1 is direct replies only, up to 20. Defaults to 3.",
    ).optional(),
    profileHandles: z.array(z.string()).describe(
        "Use this to get profile data for up to 1,000 accounts: followers, following, post counts, bio, created date, verified. Enter handles or DIDs. Each found profile is one 'profile-scraped' charge; missing accounts are not charged. Leave empty to skip. Not active yet: starts when its price starts (se...",
    ).optional(),
    peopleSearch: z.array(z.string()).describe(
        "Use this to find Bluesky accounts by name, handle or bio words, for example journalist or climate scientist. Enter up to 20 terms, each up to 100 characters. Each found account is one profile-scraped charge with followers, following, post counts, bio and verified status; an account found twice is...",
    ).optional(),
    maxPeople: z.number().int().min(1).max(2000).describe(
        "Use this to bound people search. Whole number from 1 to 2,000 accounts per term. Defaults to 100. Free plan runs stop at 25 rows in total across the new modes.",
    ).optional(),
    followersOf: z.array(z.string()).describe(
        "Use this to list who follows an account. Enter up to 20 handles or DIDs. Each listed follower is one 'follower-scraped' charge, up to 'Maximum followers per account'. Leave empty to skip. Not active yet: starts when its price starts (see Pricing in the README); until then the run stops and charge...",
    ).optional(),
    followingOf: z.array(z.string()).describe(
        "Use this to list who an account follows. Enter up to 20 handles or DIDs. Each listed account is one 'follower-scraped' charge, up to 'Maximum followers per account'. Leave empty to skip. Not active yet: starts when its price starts (see Pricing in the README); until then the run stops and charges...",
    ).optional(),
    maxFollowers: z.number().int().min(1).max(10000).describe(
        "Use this to bound follower and following lists. Whole number from 1 to 10,000 per account. Defaults to 500. Free plan runs stop at 25 rows in total across the new modes.",
    ).optional(),
});
