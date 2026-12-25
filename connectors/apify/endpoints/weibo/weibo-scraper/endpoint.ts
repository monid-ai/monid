import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zWeiboScraperBody } from "./schema/inputs.ts";

/**
 * ethereal_wool/weibo-scraper — Search Weibo (微博).
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start
 * path. The doc carries its own evidence so a free-plan notice row is
 * not billed.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Weibo",
        summary:
            "Search Weibo (微博) posts by keyword, pull user timelines and " +
            "post comments, and read the hot-search list.",
        description:
            "Searches Weibo (新浪微博), China's public microblog. Keyword " +
            "search (searchKeywords, comprehensive or realtime via sortBy, " +
            "optional originalOnly and excludePromoted filters) and user " +
            "timelines (userIds, numeric uids) return one row per post: " +
            "id, bid, text and textHtml, createdAt, repost, comment, and " +
            "like counts, picture count, URL, and the author's id, screen " +
            "name, follower count, and verification. Post comments " +
            "(postIds, up to maxCommentsPerPost each) return one row per " +
            "comment, and includeHotSearch adds the realtime hot-search " +
            "list (热搜) as trend rows with rank, keyword, and heat. Rows " +
            "carry a `type` field (post, comment, trend). maxItems caps the " +
            "combined rows.",
        docsUrl: "https://apify.com/ethereal_wool/weibo-scraper",
        categories: ["weibo"],
        notes: [
            "Billing: $0.01 per delivered row (result), charged after the " +
            "row is stored; duplicate ids are not charged.",
            "Omitting searchKeywords runs the actor's default search " +
            "(美食) first, and it can use up maxItems. With only userIds, " +
            "postIds, or includeHotSearch, pass searchKeywords: [] " +
            "explicitly.",
            "Inputs run in order (keyword search, user timelines, comments, " +
            "hot search) against one maxItems budget; " +
            "maxResultsPerKeyword splits it across keywords.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path. */
    endpoint: "/ethereal_wool/weibo-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/ethereal_wool~weibo-scraper/runs",
    },
    // the actor's own published default run timeout exceeds the
    // provider's 300 s budget (defaultRunOptions.timeoutSecs 3600,
    // 2026-12-16); maxItems reaches 100000 rows
    timeouts: { runMs: 3_600_000 },
    input: {
        schema: {
            body: zWeiboScraperBody.omit({
                // profileUrls / postUrls switch the actor to its structured
                // profile and thread export (its own knobs below), which
                // has one production run so far; not offered here
                profileUrls: true,
                includeProfile: true,
                includePosts: true,
                maxPostsPerUser: true,
                maxFollowersPerUser: true,
                maxFollowingPerUser: true,
                startDate: true,
                endDate: true,
                contentType: true,
                onlyNewPosts: true,
                postUrls: true,
                includeReplies: true,
                maxRepliesPerComment: true,
                // `keywords` aliases searchKeywords and wins when present
                keywords: true,
            }).required({
                // the limiting knob has no published default: the caller
                // states the cap (D25)
                maxItems: true,
                // omitted inputs are REJECTED before the wire, not
                // forwarded (precedent: apollo people-match)
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            // vendor charge event: "result"
            // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
            consumes: { credit: "default", amount: 0.01 },
        },
        /** maxItems caps every delivered row (src/main.py emit). */
        estimate: ({ data }) => {
            const body = data.input.body;
            return { counts: { "RESULT": body.maxItems } };
        },
        /** OVERRIDES the provider evidence (every dataset item): each
         *  stored row bills `result` (src/main.py emit), except the one
         *  uncharged notice row a free-plan refusal stores
         *  (src/paid_gate.py refuse_free_plan_run). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            return {
                counts: {
                    "RESULT": rows.filter((row) =>
                        utils.json.optionalGet(row, "$.error") !==
                            "PAID_PLAN_REQUIRED"
                    ).length,
                },
            };
        },
    },
});
