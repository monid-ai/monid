import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zXTwitterSearchScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/x-twitter-search-scraper — Search X (Twitter) Posts.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search X (Twitter) Posts",
        summary: "Public X/Twitter search by keyword, hashtag or operator, " +
            "with engagement counts, authors, media and post URLs.",
        description:
            "Searches public X (Twitter) results by keyword, hashtag or " +
            "advanced operator on the Top, Latest, Photos or Media tab, and " +
            "looks up posts, lists, communities, reposters, quotes and " +
            "account profiles. Returns text, engagement counts, author " +
            "details, media and URLs, with date, language, engagement and " +
            "author filters. Optional extras collect replies and followers. " +
            "One row per post or account.",
        docsUrl: "https://apify.com/khadinakbar/x-twitter-search-scraper",
        categories: ["twitter"],
        notes: [
            "maxResults is a run total across all searches and lookups. " +
            "Replies (includeReplies or replyTweetUrls) bill as x-reply and " +
            "followers (followerHandles) as x-follower; together they are " +
            "capped by maxExtraRows. includeReplies defaults off here.",
            "The x-trend event is on the price card, but the published input " +
            "has no trends option, so it is estimated at 0.",
        ],
    },
    endpoint: "/khadinakbar/x-twitter-search-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~x-twitter-search-scraper/runs",
    },
    input: {
        schema: {
            body: zXTwitterSearchScraperBody.extend({
                // the limiting knobs, floored and capped at the binding so
                // the estimate is deducible (D25); defaults are the actor's
                // published defaults (100 / 20 / 100 / 100); caps:
                // maxResults 1000, maxFollowersPerHandle and maxExtraRows
                // 5000 are ours (published maximum 50,000),
                // maxRepliesPerTweet 1000 is published
                maxResults: zXTwitterSearchScraperBody.shape.maxResults
                    .unwrap().min(1).max(1000).default(100),
                maxRepliesPerTweet: zXTwitterSearchScraperBody.shape
                    .maxRepliesPerTweet.unwrap().min(1).max(1000).default(20),
                maxFollowersPerHandle: zXTwitterSearchScraperBody.shape
                    .maxFollowersPerHandle.unwrap().min(1).max(5000)
                    .default(100),
                maxExtraRows: zXTwitterSearchScraperBody.shape.maxExtraRows
                    .unwrap().min(1).max(5000).default(100),
                // billed add-on: off unless asked
                includeReplies: zXTwitterSearchScraperBody.shape
                    .includeReplies.unwrap().default(false),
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
                x_search_result: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "search results",
                    // vendor charge event: "x-search-result"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-28 GOLD tier
                    consumes: { credit: "default", amount: 0.002 },
                },
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-28 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                x_reply: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "replies",
                    description: "includeReplies or replyTweetUrls",
                    // vendor charge event: "x-reply"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-28 GOLD tier
                    consumes: { credit: "default", amount: 0.001 },
                },
                x_follower: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "followers or following",
                    description: "followerHandles",
                    // vendor charge event: "x-follower"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-28 GOLD tier
                    consumes: { credit: "default", amount: 0.0002 },
                },
                x_trend: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "trending topics",
                    description: "no published input enables it",
                    // vendor charge event: "x-trend"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-28 GOLD tier
                    consumes: { credit: "default", amount: 0.001 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            // "Maximum rows to save across all searches and lookups" — a run
            // total; a request with only extras (replies or followers) has
            // no search results
            const replyPosts = (body.includeReplies ? body.maxResults : 0) +
                (body.replyTweetUrls ?? []).length;
            const lists = body.followDirection === "both" ? 2 : 1;
            const followerRows = (body.followerHandles ?? []).length *
                body.maxFollowersPerHandle * lists;
            // "Hard cap on replies + followers saved in one run"; replies
            // take the shared cap first (the dearer line, an upper bound)
            const replies = Math.min(
                replyPosts * body.maxRepliesPerTweet,
                body.maxExtraRows,
            );
            const followers = Math.min(
                followerRows,
                body.maxExtraRows - replies,
            );
            const searches = (body.queries ?? []).length +
                (body.fromUsers ?? []).length +
                (body.toUsers ?? []).length +
                (body.mentioningUsers ?? []).length +
                (body.anyWords ?? []).length +
                (body.hashtags ?? []).length +
                (body.tweetUrls ?? []).length +
                (body.listUrls ?? []).length +
                (body.communityUrls ?? []).length +
                (body.retweetersOfTweetUrls ?? []).length +
                (body.quotesOfTweetUrls ?? []).length +
                (body.accountHandles ?? []).length +
                (body.exactPhrase ? 1 : 0) +
                (body.conversationId ? 1 : 0);
            return {
                counts: {
                    x_search_result: searches > 0 ? body.maxResults : 0,
                    x_reply: replies,
                    x_follower: followers,
                    x_trend: 0,
                },
            };
        },
        /** OVERRIDES the provider evidence: live rows use recordType
         *  "tweet", "reply", "follower" and "following". Reply rows also
         *  carry parentTweetId; follower rows carry targetHandle. Search
         *  tweets in the captured run had neither field. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            let replies = 0;
            let followers = 0;
            let trends = 0;
            let search = 0;
            for (const row of rows) {
                const type = utils.json.optionalStr(row, "$.recordType") ?? "";
                const parent = utils.json.optionalStr(row, "$.parentTweetId");
                const target = utils.json.optionalStr(row, "$.targetHandle");
                if (type === "reply" || (type === "" && parent)) replies++;
                else if (
                    type === "follower" || type === "following" ||
                    (type === "" && target)
                ) followers++;
                else if (type === "trend") trends++;
                else search++;
            }
            return {
                counts: {
                    x_search_result: search,
                    x_reply: replies,
                    x_follower: followers,
                    x_trend: trends,
                },
            };
        },
    },
});
