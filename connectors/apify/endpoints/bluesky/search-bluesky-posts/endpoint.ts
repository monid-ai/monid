import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSearchBlueskyPostsBody } from "./schema/inputs.ts";

/**
 * khadinakbar/search-bluesky-posts — Search Bluesky Posts.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Bluesky Posts",
        summary: "Public Bluesky posts by keyword, phrase, hashtag, author " +
            "or date, plus account feeds, reply threads, profiles and followers.",
        description:
            "Searches public Bluesky posts by keyword, exact phrase, hashtag, " +
            "author, mention, linked site or URL, language and date range, " +
            "with engagement minimums and a new-posts-only monitoring mode. " +
            "Also reads account feeds and reply threads, looks up or searches " +
            "profiles, and exports follower and following lists. Each post " +
            "row carries text, author, timestamps, like, repost, reply and " +
            "quote counts, media and link card. No Bluesky account needed.",
        docsUrl: "https://apify.com/khadinakbar/search-bluesky-posts",
        categories: ["bluesky"],
        notes: [
            "'top' order stops at 100 posts per query; 'latest' goes to 1000.",
            "Thread replies (postUrls with includeThreadReplies) are charged " +
            "per post but their count is not known before the run.",
        ],
    },
    endpoint: "/khadinakbar/search-bluesky-posts",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~search-bluesky-posts/runs",
    },
    input: {
        schema: {
            body: zSearchBlueskyPostsBody.extend({
                // the limiting knobs, floored and capped at the binding so the
                // estimate is deducible (D25); maxResults DEF 100 = published
                // default, CAP 1000 = published maximum
                maxResults: zSearchBlueskyPostsBody.shape.maxResults
                    .unwrap().min(1).max(1000).default(100),
                // DEF 100 = published default; CAP 1000 (published 2000)
                maxPeople: zSearchBlueskyPostsBody.shape.maxPeople
                    .unwrap().min(1).max(1000).default(100),
                // DEF 100 = published prefill (published default 500);
                // CAP 1000 (published 10000)
                maxFollowers: zSearchBlueskyPostsBody.shape.maxFollowers
                    .unwrap().min(1).max(1000).default(100),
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
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-25 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                post_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "posts",
                    // vendor charge event: "post-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-25 GOLD tier
                    consumes: { credit: "default", amount: 0.00054 },
                },
                profile_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "profiles",
                    description: "profileHandles / peopleSearch",
                    // vendor charge event: "profile-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-25 GOLD tier
                    consumes: { credit: "default", amount: 0.000675 },
                },
                follower_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "follower rows",
                    description: "followersOf / followingOf",
                    // vendor charge event: "follower-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-25 GOLD tier
                    consumes: { credit: "default", amount: 0.00045 },
                },
            },
        },
        /** "Maximum posts per query" (published text) bounds each search
         *  query and each author feed; 'top' order stops at 100. Profiles
         *  are one per handle plus maxPeople per people-search term;
         *  follower rows are maxFollowers per listed account. Thread
         *  replies are unknowable up front, so postUrls count one each. */
        estimate: ({ data }) => {
            const body = data.input.body;
            const listed = (body.searchQuery ? 1 : 0) +
                (body.searchQueries?.length ?? 0);
            const queries = listed > 0 ? listed : body.exactPhrase ? 1 : 0;
            const perQuery = body.sort === "top"
                ? Math.min(body.maxResults, 100)
                : body.maxResults;
            const feeds = body.authorHandles?.length ?? 0;
            const posts = perQuery * queries + body.maxResults * feeds +
                (body.postUrls?.length ?? 0);
            const profiles = (body.profileHandles?.length ?? 0) +
                (body.peopleSearch?.length ?? 0) * body.maxPeople;
            const lists = (body.followersOf?.length ?? 0) +
                (body.followingOf?.length ?? 0);
            return {
                counts: {
                    post_scraped: posts,
                    profile_scraped: profiles,
                    follower_scraped: lists * body.maxFollowers,
                },
            };
        },
        /** OVERRIDES the provider evidence (per-line story for this card):
         *  profile rows carry recordType "profile" and follower and
         *  following rows carry recordType "follower" (published dataset
         *  schema), so mixed profile and follower runs bill each row on its
         *  own line. Post rows carry text and no recordType. Rows with
         *  neither, such as the shared test chain, fall back to which modes
         *  the input asked for. */
        evidence: ({ data, utils }) => {
            const body = data.input.body ?? {};
            const rows = Array.isArray(data.output) ? data.output : [];
            const wantsProfiles =
                (utils.json.optionalLen(body, "$.profileHandles") ?? 0) > 0 ||
                (utils.json.optionalLen(body, "$.peopleSearch") ?? 0) > 0;
            const wantsFollowers =
                (utils.json.optionalLen(body, "$.followersOf") ?? 0) > 0 ||
                (utils.json.optionalLen(body, "$.followingOf") ?? 0) > 0;
            let posts = 0;
            let profiles = 0;
            let followers = 0;
            for (const row of rows) {
                const type = utils.json.optionalStr(row, "$.recordType");
                if (type === "profile") {
                    profiles += 1;
                } else if (type === "follower") {
                    followers += 1;
                } else if (
                    typeof utils.json.optionalGet(row, "$.text") === "string"
                ) {
                    posts += 1;
                } else if (wantsFollowers && !wantsProfiles) {
                    followers += 1;
                } else if (wantsProfiles) {
                    profiles += 1;
                } else {
                    posts += 1;
                }
            }
            return {
                counts: {
                    post_scraped: posts,
                    profile_scraped: profiles,
                    follower_scraped: followers,
                },
            };
        },
    },
});
