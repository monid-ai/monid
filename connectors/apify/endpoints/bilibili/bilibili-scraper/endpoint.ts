import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBilibiliScraperBody } from "./schema/inputs.ts";

/**
 * ethereal_wool/bilibili-scraper — Search Bilibili (哔哩哔哩).
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start
 * path. The doc carries its own evidence so a free-plan notice row is
 * not billed.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Bilibili",
        summary:
            "Search Bilibili (哔哩哔哩 / B站) videos by keyword and pull " +
            "top-level comments on videos by BV id.",
        description:
            "Searches Bilibili (哔哩哔哩, B站), China's largest long-form video " +
            "community. Keyword search (searchKeywords, ordered by " +
            "relevance, publish date, views, danmaku, or favorites) returns " +
            "one row per video: bvid, aid, title, description, URL, cover, " +
            "duration, play, danmaku, like, favorite, and comment counts, " +
            "author uid and name, category, tags, and publish time. Video " +
            "comments (bvIds) return one row per top-level comment: " +
            "content, like and reply counts, author uid, name, and level, " +
            "and time. Rows carry a `type` field (video, comment). " +
            "maxItems caps the combined rows.",
        docsUrl: "https://apify.com/ethereal_wool/bilibili-scraper",
        categories: ["bilibili"],
        notes: [
            "Billing: $0.01 per delivered row (result), charged after the " +
            "row is stored; duplicate ids are not charged.",
            "Omitting searchKeywords runs the actor's default search " +
            "(编程) first, and it can use up maxItems. For comments only, " +
            "pass searchKeywords: [] explicitly.",
            "Keyword search runs before comments, and comments have no " +
            "per-video cap: the first BV id can use the whole maxItems " +
            "budget.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path. */
    endpoint: "/ethereal_wool/bilibili-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/ethereal_wool~bilibili-scraper/runs",
    },
    // the actor's own published default run timeout exceeds the
    // provider's 300 s budget (defaultRunOptions.timeoutSecs 3600,
    // 2026-12-16); maxItems reaches 100000 rows
    timeouts: { runMs: 3_600_000 },
    input: {
        schema: {
            body: zBilibiliScraperBody.omit({
                // the listing / detail / popular modes' own inputs: inert
                // once `mode` is pinned to legacy below
                keywords: true,
                sortOrder: true,
                durationFilter: true,
                pubtimeBegin: true,
                pubtimeEnd: true,
                maxResults: true,
                maxComments: true,
                maxSourcePages: true,
                creatorProfileDetail: true,
                includeTags: true,
                includeRelated: true,
                includeHotComments: true,
                // legacy branches with no production runs yet (creator
                // uploads, danmaku by cid, danmaku by video URL)
                userIds: true,
                cids: true,
                videoUrls: true,
                maxDanmaku: true,
                startSec: true,
                endSec: true,
            }).extend({
                // the mode switch, NARROWED at the binding to `legacy`
                // (keyword search + comments): the five newer modes have
                // no production runs yet
                mode: z.enum(["legacy"]).describe(
                    "Fixed to keyword search plus comments by BV id.",
                ).default("legacy"),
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
