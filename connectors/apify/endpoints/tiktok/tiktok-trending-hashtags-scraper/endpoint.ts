import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTiktokTrendingHashtagsScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/tiktok-trending-hashtags-scraper — List TikTok Trending Hashtags.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "List TikTok Trending Hashtags",
        summary: "Trending TikTok hashtags by country, industry and time " +
            "window, with posts, views and trend stage.",
        description:
            "Reads TikTok One Trends hashtag lists for one or several " +
            "countries over 7, 30 or 90 days, by industry or all industry " +
            "lists combined, and returns each hashtag's rank, post count, " +
            "video views, daily popularity curve, trend stage and top " +
            "creators. Optional deep dive adds audience age, top countries " +
            "and top videos. One row per hashtag.",
        docsUrl:
            "https://apify.com/khadinakbar/tiktok-trending-hashtags-scraper",
        categories: ["tiktok"],
        notes: [
            "TikTok publishes about 3 public hashtags per list; " +
            "allIndustryLists or fullRankings return more, so maxResults is " +
            "an upper bound per country.",
            "deepDive (off by default) bills hashtag_deep_dive per hashtag " +
            "that receives one, up to deepDiveMax per run.",
        ],
    },
    endpoint: "/khadinakbar/tiktok-trending-hashtags-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~tiktok-trending-hashtags-scraper/runs",
    },
    input: {
        schema: {
            body: zTiktokTrendingHashtagsScraperBody.extend({
                // the limiting knobs, floored and capped at the binding so
                // the estimate is deducible (D25); defaults/caps are the
                // actor's published default/maximum (100 and 10 / 100)
                maxResults: zTiktokTrendingHashtagsScraperBody.shape.maxResults
                    .unwrap().min(1).max(100).default(100),
                deepDiveMax: zTiktokTrendingHashtagsScraperBody.shape
                    .deepDiveMax.unwrap().min(1).max(100).default(10),
                // the paid add-on is off unless asked
                deepDive: zTiktokTrendingHashtagsScraperBody.shape.deepDive
                    .unwrap().default(false),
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
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-24 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                hashtag_extracted: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "hashtags",
                    // vendor charge event: "hashtag-extracted"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-24 GOLD tier
                    consumes: { credit: "default", amount: 0.0015 },
                },
                hashtag_deep_dive: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "hashtag deep dives",
                    description: "deepDive on, up to deepDiveMax per run",
                    // vendor charge event: "hashtag-deep-dive"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-24 GOLD tier
                    consumes: { credit: "default", amount: 0.01 },
                },
            },
        },
        /** maxResults is per country ("Max Hashtags applies to each
         *  country"); countries replaces the single country when set.
         *  deepDiveMax is a run total ("Most hashtags that get a deep dive
         *  in this run"). */
        estimate: ({ data }) => {
            const body = data.input.body;
            const markets = (body.countries ?? []).length || 1;
            const hashtags = body.maxResults * markets;
            return {
                counts: {
                    hashtag_extracted: hashtags,
                    hashtag_deep_dive: body.deepDive
                        ? Math.min(body.deepDiveMax, hashtags)
                        : 0,
                },
            };
        },
        /** OVERRIDES the provider evidence (per-line story for this card):
         *  every row is a hashtag; a deep dive is billed only for rows that
         *  carry a deep_dive object, at most deepDiveMax. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body ?? {};
            const on = utils.json.optionalGet(body, "$.deepDive") === true;
            const max = Number(
                utils.json.optionalGet(body, "$.deepDiveMax") ?? 10,
            );
            const dived = rows.filter((row) => {
                const dive = utils.json.optionalGet(row, "$.deep_dive");
                return dive !== undefined && dive !== null;
            }).length;
            return {
                counts: {
                    hashtag_extracted: rows.length,
                    hashtag_deep_dive: on ? Math.min(dived, max) : 0,
                },
            };
        },
    },
});
