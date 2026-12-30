import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zRedditPostsCommentsScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/reddit-posts-comments-scraper — Scrape Reddit Posts and Comments.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrape Reddit Posts and Comments",
        summary:
            "Public Reddit posts, comment threads, keyword search results " +
            "and subreddit stats as structured rows.",
        description:
            "Reads public Reddit subreddits, keyword searches (site-wide or " +
            "within one subreddit), post URLs and comment links, and returns " +
            "posts with score, comment count, flair and media, their comment " +
            "threads up to a per-post cap and depth, and one analytics record " +
            "per subreddit (subscribers, active users, rules). Filters for " +
            "dates, score, keywords, authors and post types. One row per " +
            "post, comment or subreddit.",
        docsUrl: "https://apify.com/khadinakbar/reddit-posts-comments-scraper",
        categories: ["reddit"],
        notes: [
            "Posts, comments and subreddit analytics records all bill as " +
            "result-found; maxPosts is shared across all sources and " +
            "maxCommentsPerPost applies to each post (0 returns posts only).",
            "The AI sentiment add-on (enableAiAnalysis, customLabels) is not " +
            "on the price card in effect on 2026-12-30; enableAiAnalysis " +
            "defaults off here, and a non-empty customLabels list turns AI " +
            "analysis on.",
        ],
    },
    endpoint: "/khadinakbar/reddit-posts-comments-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~reddit-posts-comments-scraper/runs",
    },
    input: {
        schema: {
            body: zRedditPostsCommentsScraperBody.extend({
                // the limiting knobs, floored and capped at the binding so
                // the estimate is deducible (D25); defaults are the actor's
                // published defaults (25 / 25); maxPosts cap 1000 is ours
                // (published maximum 10,000); maxCommentsPerPost keeps the
                // published 0..500 range — 0 means posts only, not unlimited
                maxPosts: zRedditPostsCommentsScraperBody.shape.maxPosts
                    .unwrap().min(1).max(1000).default(25),
                maxCommentsPerPost: zRedditPostsCommentsScraperBody.shape
                    .maxCommentsPerPost.unwrap().min(0).max(500).default(25),
                // pinned at the actor's published defaults so the estimate
                // knows which rows fire
                includeComments: zRedditPostsCommentsScraperBody.shape
                    .includeComments.unwrap().default(true),
                includeSubredditAnalytics: zRedditPostsCommentsScraperBody
                    .shape.includeSubredditAnalytics.unwrap().default(true),
                // paid AI add-on: off unless asked
                enableAiAnalysis: zRedditPostsCommentsScraperBody.shape
                    .enableAiAnalysis.unwrap().default(false),
            }),
        },
    },
    usage: {
        /** The WHOLE published card (design D29): every charge event the
         *  actor publishes is a line, ids normalize from the event names
         *  (D28), amounts are the Business-tier rates. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-14 GOLD tier
                    consumes: { credit: "default", amount: 0.005 },
                },
                result_found: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "posts, comments and subreddit records",
                    // vendor charge event: "result-found"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-14 GOLD tier
                    consumes: { credit: "default", amount: 0.0012 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            // "For several sources the cap is shared across them" — maxPosts
            // is a run total; "Most comments per post" — per post
            const comments = body.includeComments
                ? body.maxPosts * body.maxCommentsPerPost
                : 0;
            // "One analytics record per subreddit"
            const analytics = body.includeSubredditAnalytics
                ? (body.subredditUrls ?? []).length
                : 0;
            return {
                counts: { result_found: body.maxPosts + comments + analytics },
            };
        },
        /** OVERRIDES the provider evidence: outputFormat "threads" saves
         *  one dataset row per post with its comments nested in comments[].
         *  Each nested comment is still one result-found event. Flat rows
         *  have no comments array, so they count as one each. */
        evidence: ({ data }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const nested = (value: unknown): number => {
                if (!Array.isArray(value)) return 0;
                let n = 0;
                for (const item of value) {
                    n += 1;
                    if (item && typeof item === "object") {
                        const rec = item as Record<string, unknown>;
                        n += nested(rec.comments);
                        n += nested(rec.replies);
                    }
                }
                return n;
            };
            let result_found = 0;
            for (const row of rows) {
                result_found += 1;
                if (row && typeof row === "object") {
                    result_found += nested(
                        (row as Record<string, unknown>).comments,
                    );
                }
            }
            return { counts: { result_found } };
        },
    },
});
