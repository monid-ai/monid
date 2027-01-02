import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zWechatChannelsScraperBody } from "./schema/inputs.ts";

/**
 * ethereal_wool/wechat-channels-scraper — Search WeChat Channels (视频号).
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the card has two metered lines, so
 * the doc carries its own evidence.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search WeChat Channels Videos",
        summary:
            "Search WeChat Channels (视频号) videos and accounts by keyword, " +
            "or fetch full video detail with engagement counts by video id.",
        description:
            "Searches WeChat Channels (微信视频号), the short-video feed " +
            "inside WeChat, which has no public web search. Keyword search " +
            "(searchKeywords, ranked by relevance, newest, or both) returns " +
            "one row per video: id, objectId, exportId, title, description, " +
            "duration, publish time, like and comment counts, cover and " +
            "video URLs, and the author's username and nickname. Account " +
            "search (userKeywords) returns one row per channel: username, " +
            "nickname, description, and avatar. Video detail (videoIds, a " +
            "numeric objectId or an exportId from search) returns one " +
            "videoDetail row with like, read, comment, favorite, forward, " +
            "and friend-like counts, region, file size, and the " +
            "download-ready media URL with its decode key. Rows carry a " +
            "`type` field (video, channel, videoDetail). Chinese keywords " +
            "return the most results. maxItems caps the combined rows.",
        docsUrl: "https://apify.com/ethereal_wool/wechat-channels-scraper",
        categories: ["wechat"],
        notes: [
            "Billing: $0.01 per delivered row (result), plus $0.02 per " +
            "delivered videoDetail row (video-detail), so one video detail " +
            "costs $0.03. Charged only after a row is stored; duplicate ids " +
            "and failed lookups are not charged.",
            "Omitting searchKeywords runs the actor's default search " +
            "(美食) first, and it can use up maxItems. With only videoIds " +
            "or userKeywords, pass searchKeywords: [] explicitly.",
            "The three inputs run in order (video search, account search, " +
            "video detail) against one maxItems budget.",
            "exportIds (export/...) expire; prefer the numeric objectId " +
            "from a search row for later detail lookups.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path. */
    endpoint: "/ethereal_wool/wechat-channels-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/ethereal_wool~wechat-channels-scraper/runs",
    },
    // the actor's own published default run timeout exceeds the
    // provider's 300 s budget (defaultRunOptions.timeoutSecs 3600,
    // 2026-12-16); a 208-row search has taken 956 s
    timeouts: { runMs: 3_600_000 },
    input: {
        schema: {
            body: zWechatChannelsScraperBody.omit({
                // the feed and comment operations' own inputs: inert once
                // `operation` is pinned to standard below
                channels: true,
                videos: true,
                collections: true,
                collectionChannel: true,
                searchKeyword: true,
                maxPages: true,
                parentCommentId: true,
                expandReplies: true,
                // share-link previews (shareUrls) replace every other input
                // and have one production run so far; not offered here
                shareUrls: true,
            }).extend({
                // the mode switch, NARROWED at the binding to `standard`
                // (search, account search, video detail): the five feed
                // operations have no production runs yet, and videoComments
                // can end FAILED on an unrecognized upstream page after
                // earlier rows were already charged
                operation: z.enum(["standard"]).describe(
                    "Fixed to the combined search / account search / video " +
                        "detail operation.",
                ).default("standard"),
                // the limiting knob at the actor's VERIFIED published
                // default (schema `default` 50, build 0.3.9) (D25)
                maxItems: zWechatChannelsScraperBody.shape.maxItems.unwrap()
                    .default(50),
                // omitted inputs are REJECTED before the wire, not
                // forwarded (precedent: apollo people-match)
            }).strict(),
        },
    },
    usage: {
        /** The WHOLE published card (design D29): both charge events the
         *  actor publishes are lines; ids normalize from the event names
         *  (D28). The actor publishes no platform events. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                result: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "rows",
                    description: "every delivered video, channel, or " +
                        "videoDetail row",
                    // vendor charge event: "result"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.01 },
                },
                video_detail: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "video details",
                    description: "one per delivered videoDetail row " +
                        "(videoIds), on top of its row charge",
                    // vendor charge event: "video-detail"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.02 },
                },
            },
        },
        /** maxItems caps every delivered row (src/main.py emit); a detail
         *  lookup can bill only for a videoIds entry inside that cap. */
        estimate: ({ data }) => {
            const body = data.input.body;
            const ids = body.videoIds?.length ?? 0;
            return {
                counts: {
                    result: body.maxItems,
                    video_detail: Math.min(ids, body.maxItems),
                },
            };
        },
        /** OVERRIDES the provider evidence: every stored row bills `result`
         *  (src/main.py emit); a stored videoDetail row also bills
         *  `video-detail` (src/main.py, `if scraped > before`). The one
         *  uncharged notice row a free-plan refusal stores
         *  (src/paid_gate.py refuse_free_plan_run) bills nothing. */
        evidence: ({ data, utils }) => {
            const rows = (Array.isArray(data.output) ? data.output : [])
                .filter((row) =>
                    utils.json.optionalGet(row, "$.error") !==
                        "PAID_PLAN_REQUIRED"
                );
            const details = rows.filter((row) =>
                utils.json.optionalGet(row, "$.type") === "videoDetail"
            ).length;
            return {
                counts: { result: rows.length, video_detail: details },
            };
        },
    },
});
