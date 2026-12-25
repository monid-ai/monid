import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zRedditScraperBody } from "./schema/inputs.ts";
import { zRedditScraperOutput } from "./schema/output.ts";

/** Names and search terms: none blank. An empty list estimates 0. */
const zNames = z.array(z.string().min(1));
const vendor = zRedditScraperBody.shape;

/** A Reddit post or comment permalink. A `pattern`, because a cross-field or
 *  `.refine` rule does not survive compilation. Community, user and search
 *  URLs are refused: nothing in such a URL says which limit bounds it. */
const zRedditPostUrl = z.object({
    url: z.string().regex(
        /^https?:\/\/(?:[a-z]+\.)?reddit\.com\/(?:(?:r|u|user)\/[A-Za-z0-9_-]+\/)?comments\/[A-Za-z0-9]+(?:[/?#]\S*)?$/,
    ).describe(
        "Post or comment permalink, e.g. " +
            "https://www.reddit.com/r/python/comments/1abc23/title/",
    ),
}).strict();

/*
 * ONE SOURCE PER RUN. Each arm is one mode + one source, and requires every
 * limit that bounds it, so the estimate is exact arithmetic. Arms are STRICT
 * (unlike the other apify docs): a key passed through unchecked could switch
 * on a second source the hold never priced. An item reachable from two
 * sources is also delivered, and charged, twice by the actor.
 */
const zPostsByCommunity = zRedditScraperBody.pick({
    maxPostsPerCommunity: true,
    communitySort: true,
    communityTimeFilter: true,
    includeNsfw: true,
}).required({ maxPostsPerCommunity: true }).extend({
    scrapeMode: z.literal("posts"),
    communityNames: zNames.describe(vendor.communityNames.description!),
}).strict();

const zPostsByCommunitySearch = zPostsByCommunity.extend({
    communityQueries: zNames.describe(vendor.communityQueries.description!),
}).strict();

const zPostsByUser = zRedditScraperBody.pick({
    maxPostsPerUser: true,
    userSort: true,
    userTimeFilter: true,
    includeNsfw: true,
}).required({ maxPostsPerUser: true }).extend({
    scrapeMode: z.literal("posts"),
    usernames: zNames.describe(vendor.usernames.description!),
}).strict();

const zPostsBySearch = zRedditScraperBody.pick({
    maxSearchResultsPerQuery: true,
    searchSort: true,
    searchTimeFilter: true,
}).required({ maxSearchResultsPerQuery: true }).extend({
    scrapeMode: z.literal("posts"),
    searchQueries: zNames.describe(vendor.searchQueries.description!),
}).strict();

const zCommentsByPost = zRedditScraperBody.pick({
    maxCommentsPerPost: true,
    commentSort: true,
    maxCommentDepth: true,
    includeNsfw: true,
}).required({ maxCommentsPerPost: true }).extend({
    scrapeMode: z.literal("comments"),
    startUrls: z.array(zRedditPostUrl).describe(
        "Post or comment permalinks. A comment permalink returns that one " +
            "comment.",
    ),
}).strict();

const zCommentsByCommunity = zRedditScraperBody.pick({
    maxPostsPerCommunity: true,
    maxCommentsPerPost: true,
    communitySort: true,
    communityTimeFilter: true,
    commentSort: true,
    maxCommentDepth: true,
    includeNsfw: true,
}).required({ maxPostsPerCommunity: true, maxCommentsPerPost: true }).extend({
    scrapeMode: z.literal("comments"),
    communityNames: zNames.describe(vendor.communityNames.description!),
}).strict();

const zCommunitiesByName = zRedditScraperBody.pick({
    includeCommunityRules: true,
    includeNsfw: true,
}).extend({
    scrapeMode: z.literal("communities"),
    communityNames: zNames.describe(vendor.communityNames.description!),
}).strict();

const zCommunitiesBySearch = zRedditScraperBody.pick({
    maxSearchResultsPerQuery: true,
    includeCommunityRules: true,
}).required({ maxSearchResultsPerQuery: true }).extend({
    scrapeMode: z.literal("communities"),
    searchQueries: zNames.describe(vendor.searchQueries.description!),
}).strict();

const zUsersByName = z.object({
    scrapeMode: z.literal("users"),
    usernames: zNames.describe(vendor.usernames.description!),
}).strict();

const zUsersBySearch = zRedditScraperBody.pick({
    maxSearchResultsPerQuery: true,
    searchSort: true,
}).required({ maxSearchResultsPerQuery: true }).extend({
    scrapeMode: z.literal("users"),
    searchQueries: zNames.describe(vendor.searchQueries.description!),
}).strict();

/**
 * apify/reddit-scraper — Apify's own Reddit scraper.
 *
 * `start` and `poll` are inherited: a run that fails is an error, unbilled.
 * `stop` is overridden because Apify charges per item AS THE RUN PRODUCES
 * IT: a run that is cancelled or out of time returns, and bills, the items
 * scraped by then.
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrape Reddit",
        summary: "Scrape Reddit posts, comments, communities, and user " +
            "profiles with Apify's own maintained scraper.",
        description: "Scrapes public Reddit data without login, using the " +
            "scraper Apify maintains itself. Pick a scrapeMode: posts (from " +
            "communities, users, or a search), comments (from post links or " +
            "a community's posts), communities, or users (each by name or " +
            "search). Billed per item returned, " +
            "at a rate set by the mode, plus a small fee per run.",
        docsUrl: "https://apify.com/apify/reddit-scraper",
        categories: ["reddit"],
        notes: [
            "One source per run: for example communityNames together with " +
            "searchQueries is rejected. Send a separate run for each source.",
            "startUrls takes post and comment links only, in comments mode. " +
            "For a community or a user, pass communityNames or usernames.",
            "A name, link or search that yields nothing returns one row with " +
            "a reasonCode, billed at the lower no-result rate.",
            "A run that is cancelled, or still going after 600 seconds, " +
            "returns and bills the items scraped by then, so a short list " +
            "can mean the run did not finish. With no items it is not " +
            "billed. A run that fails is not billed.",
            "A name or link listed twice is scraped, and billed, twice.",
        ],
    },
    /** PUBLIC identity: the actor's own slug path (design D22). */
    endpoint: "/apify/reddit-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/apify~reddit-scraper/runs",
    },
    // same budget as trudax/reddit-scraper-lite; throughput is unmeasured
    timeouts: { runMs: 600_000 },
    input: {
        schema: {
            body: z.union([
                zPostsByCommunity,
                zPostsByCommunitySearch,
                zPostsByUser,
                zPostsBySearch,
                zCommentsByPost,
                zCommentsByCommunity,
                zCommunitiesByName,
                zCommunitiesBySearch,
                zUsersByName,
                zUsersBySearch,
            ]).describe(
                "Pick a scrapeMode, exactly one source for it, and the " +
                    "limits listed with that source.",
            ),
        },
    },
    output: { schema: zRedditScraperOutput },
    lifecycle: {
        /** Runs on our time limit AND on a caller's cancel: abort, wait for
         *  the run to stop charging, then settle what it scraped. */
        stop: async ({ data, utils, logger }) => {
            const runId = data.lifecycle.state.externalRunId;
            if (runId === undefined) {
                throw Object.assign(
                    new Error("apify stop without externalRunId in state"),
                    { retriable: false },
                );
            }
            const runPath = "/v2/actor-runs/" + encodeURIComponent(runId);
            let abortSent = false;
            // lost requests and 429/5xx answers; three end the wait, so a
            // cancel is not held for ten 30 s requests
            let failures = 0;
            for (
                let attempt = 0;
                attempt < 10 && failures < 3;
                attempt += 1
            ) {
                if (attempt > 0) await utils.sleep(3_000);
                try {
                    if (!abortSent) {
                        const aborted = await utils.http({
                            method: "POST",
                            path: runPath + "/abort",
                        });
                        if (aborted.status === 429 || aborted.status >= 500) {
                            // the run may still be charging: send it again
                            failures += 1;
                        } else {
                            abortSent = true;
                        }
                        if (aborted.status < 200 || aborted.status >= 300) {
                            // a finished run refuses the abort; the reads
                            // below decide
                            logger.warn("apify abort refused", {
                                runId,
                                status: aborted.status,
                            });
                        }
                    }
                    const res = await utils.http({
                        method: "GET",
                        path: runPath,
                    });
                    if (res.status === 429 || res.status >= 500) {
                        throw new Error("run HTTP " + res.status);
                    }
                    if (res.status < 200 || res.status >= 300) break;
                    const status = utils.json.optionalGet(
                        res.body,
                        "$.data.status",
                    );
                    if (
                        status !== "SUCCEEDED" && status !== "FAILED" &&
                        status !== "ABORTED" && status !== "TIMED-OUT"
                    ) continue;
                    // a failed run is not billed, stopped or not
                    if (status === "FAILED") return;
                    const datasetId = utils.json.optionalGet(
                        res.body,
                        "$.data.defaultDatasetId",
                    ) ?? utils.json.optionalGet(
                        data.lifecycle.state,
                        "$.data.datasetId",
                    );
                    if (typeof datasetId !== "string" || datasetId === "") {
                        break;
                    }
                    const rows = await utils.http({
                        method: "GET",
                        path: "/v2/datasets/" + encodeURIComponent(datasetId) +
                            "/items",
                    });
                    if (rows.status === 429 || rows.status >= 500) {
                        throw new Error("dataset HTTP " + rows.status);
                    }
                    if (rows.status < 200 || rows.status >= 300) break;
                    const items = Array.isArray(rows.body) ? rows.body : [];
                    // cut short with nothing to deliver: nothing billed
                    if (items.length === 0 && status !== "SUCCEEDED") return;
                    const kind = "COMPLETED";
                    const phase = "settled";
                    return {
                        kind,
                        httpStatus: 200,
                        output: items,
                        state: {
                            externalRunId: runId,
                            data: { phase, datasetId },
                        },
                    };
                } catch (error) {
                    failures += 1;
                    logger.warn("apify stop request failed", {
                        runId,
                        error: String(error),
                    });
                }
            }
            const kind = "UNRESOLVED";
            return {
                kind,
                reason: "Apify run " + runId +
                    " did not settle after abort; it may have charged",
            };
        },
    },
    usage: {
        /** The WHOLE published card (design D29). Business-tier (GOLD)
         *  prices, /v2/acts pricingInfo read 2026-12-22. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "base fee",
                    // "apify-actor-start" is $0.001 per GB of run memory and
                    // the actor is fixed at 2 GB (min = max = 2048 MB)
                    consumes: { credit: "default", amount: 0.001 * 2 },
                },
                post: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "posts",
                    consumes: { credit: "default", amount: 0.0025 },
                },
                comment: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "comments",
                    consumes: { credit: "default", amount: 0.002 },
                },
                community: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "communities",
                    consumes: { credit: "default", amount: 0.004 },
                },
                community_with_rules: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "communities with rules",
                    description: "communities returned with " +
                        "includeCommunityRules on",
                    consumes: { credit: "default", amount: 0.006 },
                },
                user: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "users",
                    consumes: { credit: "default", amount: 0.001 },
                },
                no_result: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "no-result rows",
                    description: "a requested name, link or search that " +
                        "yielded nothing",
                    consumes: { credit: "default", amount: 0.0005 },
                },
            },
        },
        /** The most items the run can return, at the mode's rate. no_result
         *  is promised at 0: such a row REPLACES at least one item of a
         *  source and costs less, so it never exceeds this estimate. */
        estimate: ({ data }) => {
            const body = data.input.body;
            switch (body.scrapeMode) {
                case "posts": {
                    // no search terms leaves the communities' own listing
                    const posts = "communityNames" in body
                        ? body.communityNames.length *
                            ("communityQueries" in body
                                ? Math.max(1, body.communityQueries.length)
                                : 1) *
                            body.maxPostsPerCommunity
                        : "usernames" in body
                        ? body.usernames.length * body.maxPostsPerUser
                        : body.searchQueries.length *
                            body.maxSearchResultsPerQuery;
                    return { counts: { post: posts, no_result: 0 } };
                }
                case "comments": {
                    const posts = "startUrls" in body
                        ? body.startUrls.length
                        : body.communityNames.length *
                            body.maxPostsPerCommunity;
                    return {
                        counts: {
                            comment: posts * body.maxCommentsPerPost,
                            no_result: 0,
                        },
                    };
                }
                case "communities": {
                    const communities = "communityNames" in body
                        ? body.communityNames.length
                        : body.searchQueries.length *
                            body.maxSearchResultsPerQuery;
                    return {
                        counts: body.includeCommunityRules === true
                            ? {
                                community_with_rules: communities,
                                no_result: 0,
                            }
                            : { community: communities, no_result: 0 },
                    };
                }
                case "users": {
                    const users = "usernames" in body
                        ? body.usernames.length
                        : body.searchQueries.length *
                            body.maxSearchResultsPerQuery;
                    return { counts: { user: users, no_result: 0 } };
                }
            }
        },
        /** Rows carrying a reasonCode are no-result rows; every other row is
         *  one item of the requested mode. */
        evidence: ({ data, utils }) => {
            const items = Array.isArray(data.output) ? data.output : [];
            const missed = items.filter((item) =>
                typeof utils.json.optionalGet(item, "$.reasonCode") ===
                    "string"
            ).length;
            const found = items.length - missed;
            const body = data.input.body ?? {};
            const mode = utils.json.optionalGet(body, "$.scrapeMode");
            const line = mode === "posts"
                ? "post"
                : mode === "comments"
                ? "comment"
                : mode === "users"
                ? "user"
                : utils.json.optionalGet(body, "$.includeCommunityRules") ===
                        true
                ? "community_with_rules"
                : "community";
            return { counts: { [line]: found, no_result: missed } };
        },
    },
});
