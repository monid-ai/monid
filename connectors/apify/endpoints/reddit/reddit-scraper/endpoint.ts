import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zRedditPostUrl, zRedditScraperBody } from "./schema/inputs.ts";
import { zRedditScraperOutput } from "./schema/output.ts";

/** Names and search terms: none blank. An empty list estimates 0. */
const zNames = z.array(z.string().min(1));
const vendor = zRedditScraperBody.shape;

/*
 * ONE SOURCE PER RUN. Each arm is one mode + one source, and requires every
 * limit that bounds it, so the estimate is exact arithmetic. Arms are STRICT
 * (unlike the other apify docs): a key passed through unchecked could switch
 * on a second source the hold never priced. An item reachable from two
 * sources is also delivered, and charged, twice by the actor.
 */
const zPostsByCommunity = z.object({
    scrapeMode: z.literal("posts"),
    communityNames: zNames.describe(vendor.communityNames.description!),
    maxPostsPerCommunity: vendor.maxPostsPerCommunity.unwrap(),
    communitySort: vendor.communitySort,
    communityTimeFilter: vendor.communityTimeFilter,
    includeNsfw: vendor.includeNsfw,
}).strict();

const zPostsByCommunitySearch = zPostsByCommunity.extend({
    communityQueries: zNames.describe(vendor.communityQueries.description!),
}).strict();

const zPostsByUser = z.object({
    scrapeMode: z.literal("posts"),
    usernames: zNames.describe(vendor.usernames.description!),
    maxPostsPerUser: vendor.maxPostsPerUser.unwrap(),
    userSort: vendor.userSort,
    userTimeFilter: vendor.userTimeFilter,
    includeNsfw: vendor.includeNsfw,
}).strict();

const zPostsBySearch = z.object({
    scrapeMode: z.literal("posts"),
    searchQueries: zNames.describe(vendor.searchQueries.description!),
    maxSearchResultsPerQuery: vendor.maxSearchResultsPerQuery.unwrap(),
    searchSort: vendor.searchSort,
    searchTimeFilter: vendor.searchTimeFilter,
}).strict();

const zCommentsByPost = z.object({
    scrapeMode: z.literal("comments"),
    startUrls: z.array(zRedditPostUrl).describe(
        "Post or comment permalinks. A comment permalink returns that one " +
            "comment.",
    ),
    maxCommentsPerPost: vendor.maxCommentsPerPost.unwrap(),
    commentSort: vendor.commentSort,
    maxCommentDepth: vendor.maxCommentDepth,
    includeNsfw: vendor.includeNsfw,
}).strict();

const zCommentsByCommunity = z.object({
    scrapeMode: z.literal("comments"),
    communityNames: zNames.describe(vendor.communityNames.description!),
    maxPostsPerCommunity: vendor.maxPostsPerCommunity.unwrap(),
    maxCommentsPerPost: vendor.maxCommentsPerPost.unwrap(),
    communitySort: vendor.communitySort,
    communityTimeFilter: vendor.communityTimeFilter,
    commentSort: vendor.commentSort,
    maxCommentDepth: vendor.maxCommentDepth,
    includeNsfw: vendor.includeNsfw,
}).strict();

const zCommunitiesByName = z.object({
    scrapeMode: z.literal("communities"),
    communityNames: zNames.describe(vendor.communityNames.description!),
    includeCommunityRules: vendor.includeCommunityRules,
    includeNsfw: vendor.includeNsfw,
}).strict();

const zCommunitiesBySearch = z.object({
    scrapeMode: z.literal("communities"),
    searchQueries: zNames.describe(vendor.searchQueries.description!),
    maxSearchResultsPerQuery: vendor.maxSearchResultsPerQuery.unwrap(),
    includeCommunityRules: vendor.includeCommunityRules,
}).strict();

const zUsersByName = z.object({
    scrapeMode: z.literal("users"),
    usernames: zNames.describe(vendor.usernames.description!),
}).strict();

const zUsersBySearch = z.object({
    scrapeMode: z.literal("users"),
    searchQueries: zNames.describe(vendor.searchQueries.description!),
    maxSearchResultsPerQuery: vendor.maxSearchResultsPerQuery.unwrap(),
    searchSort: vendor.searchSort,
}).strict();

/**
 * apify/reddit-scraper — Apify's own Reddit scraper.
 *
 * `start` is inherited from the provider. `poll` and `stop` are overridden
 * for one reason: Apify charges per item AS THE RUN PRODUCES IT, so a run
 * that times out, fails or is cancelled has already been paid for. Both hooks
 * deliver whatever was scraped and settle it by row, instead of zero-billing.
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
            "A run that stops early (600-second limit, cancellation or a " +
            "scraper failure) returns and bills the items scraped by then, " +
            "so a short list can mean the run did not finish.",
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
        poll: async ({ data, utils, logger }) => {
            const runId = data.lifecycle.state.externalRunId;
            if (runId === undefined) {
                throw Object.assign(
                    new Error("apify poll without externalRunId in state"),
                    { retriable: false },
                );
            }
            const res = await utils.http({
                method: "GET",
                path: "/v2/actor-runs/" + encodeURIComponent(runId),
            });
            if (res.status === 429 || res.status >= 500) {
                // the LOOKUP failed, not the run, which is still charging us
                return { kind: "RUNNING", pollAfterMs: 10_000 };
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            // keyed on status, not exitCode: an aborted or timed-out run may
            // carry no exit code and would otherwise look alive forever
            const status = utils.json.optionalGet(res.body, "$.data.status");
            if (
                status !== "SUCCEEDED" && status !== "FAILED" &&
                status !== "ABORTED" && status !== "TIMED-OUT"
            ) {
                return { kind: "RUNNING" };
            }
            const datasetId = utils.json.optionalGet(
                res.body,
                "$.data.defaultDatasetId",
            ) ?? utils.json.optionalGet(
                data.lifecycle.state,
                "$.data.datasetId",
            );
            if (typeof datasetId !== "string" || datasetId === "") {
                throw new Error("Apify run has no default dataset id");
            }
            const rows = await utils.http({
                method: "GET",
                path: "/v2/datasets/" + encodeURIComponent(datasetId) +
                    "/items",
            });
            if (rows.status === 429 || rows.status >= 500) {
                // paid-for rows exist: retry the read on the next tick
                return { kind: "RUNNING", pollAfterMs: 10_000 };
            }
            if (rows.status < 200 || rows.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: rows.status,
                    output: rows.body,
                };
            }
            const items = Array.isArray(rows.body) ? rows.body : [];
            if (status !== "SUCCEEDED" && items.length === 0) {
                const message = utils.json.optionalGet(
                    res.body,
                    "$.data.statusMessage",
                );
                logger.warn("apify actor run ended with no items", {
                    runId,
                    status,
                });
                return {
                    kind: "COMPLETED",
                    // OURS synthesized / THEIRS was a 200 (design D12)
                    httpStatus: 500,
                    providerHttpStatus: 200,
                    output: {
                        message: typeof message === "string" && message !== ""
                            ? message
                            : "Actor run ended " + status,
                    },
                };
            }
            const phase = "settled";
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: items,
                state: { externalRunId: runId, data: { phase, datasetId } },
            };
        },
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
            let failures = 0;
            for (let attempt = 0; attempt < 10; attempt += 1) {
                if (attempt > 0) await utils.sleep(3_000);
                try {
                    if (!abortSent) {
                        const aborted = await utils.http({
                            method: "POST",
                            path: runPath + "/abort",
                        });
                        abortSent = true;
                        if (aborted.status < 200 || aborted.status >= 300) {
                            // an already-finished run refuses; the reads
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
                    if (res.status < 200 || res.status >= 300) continue;
                    const status = utils.json.optionalGet(
                        res.body,
                        "$.data.status",
                    );
                    if (
                        status !== "SUCCEEDED" && status !== "FAILED" &&
                        status !== "ABORTED" && status !== "TIMED-OUT"
                    ) continue;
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
                    if (rows.status < 200 || rows.status >= 300) continue;
                    const items = Array.isArray(rows.body) ? rows.body : [];
                    // nothing to deliver: a plain stop, nothing billed
                    if (items.length === 0) return;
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
                    // no answer (network, timeout): try again, but do not
                    // hold a cancel for ten 30 s timeouts
                    failures += 1;
                    logger.warn("apify stop request failed", {
                        runId,
                        error: String(error),
                    });
                    if (failures === 3) break;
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
