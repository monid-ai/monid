import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTiktokTrendingVideosScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/tiktok-trending-videos-scraper — List TikTok Trending Videos.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "List TikTok Trending Videos",
        summary: "Trending TikTok videos from Explore, For You or the weekly " +
            "Top 100 chart, with views and engagement.",
        description:
            "Reads the videos TikTok is pushing now from the Explore feed " +
            "(21 categories), the For You feed, country feeds, or the weekly " +
            "Top 100 chart, and returns each video's link, caption, views, " +
            "likes, comments, shares, engagement rate, views per hour, " +
            "creator, sound and hashtags. Filters by views, engagement and " +
            "age. One row per video.",
        docsUrl: "https://apify.com/khadinakbar/tiktok-trending-videos-scraper",
        categories: ["tiktok", "video-search"],
        notes: [
            "maxResults applies per country (regions, up to 5); the weekly " +
            "chart holds at most 100 videos for one chartCountry.",
            "Filters run before billing, so maxResults is an upper bound.",
        ],
    },
    endpoint: "/khadinakbar/tiktok-trending-videos-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~tiktok-trending-videos-scraper/runs",
    },
    input: {
        schema: {
            body: zTiktokTrendingVideosScraperBody.extend({
                // the limiting knob, floored and capped at the binding so the
                // estimate is deducible (D25); default = the actor's
                // published default (50), cap = its published maximum (500)
                maxResults: zTiktokTrendingVideosScraperBody.shape.maxResults
                    .unwrap().min(1).max(500).default(50),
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
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-28 GOLD tier
                    consumes: { credit: "default", amount: 0.006 },
                },
                trending_video: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "videos",
                    // vendor charge event: "trending-video"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-28 GOLD tier
                    consumes: { credit: "default", amount: 0.0016 },
                },
            },
        },
        /** maxResults is per country ("Maximum videos to return for each
         *  country"; regions overrides region). The weekly chart is one
         *  chartCountry with at most 100 videos. */
        estimate: ({ data }) => {
            const body = data.input.body;
            if (body.feed === "weeklyChart") {
                return {
                    counts: { trending_video: Math.min(body.maxResults, 100) },
                };
            }
            const countries = (body.regions ?? []).length || 1;
            return { counts: { trending_video: body.maxResults * countries } };
        },
    },
});
