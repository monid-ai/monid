import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTiktokAdsScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/tiktok-ads-scraper — List TikTok Top Ads.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "List TikTok Top Ads",
        summary: "Scrape TikTok Creative Center Top Ads: video, brand, CTR " +
            "rank, likes, budget level, objective and industry.",
        description:
            "Pulls TikTok Creative Center Top Ads for one or many markets " +
            "and industries, with period, objective, likes band, keyword " +
            "and video-length filters, or looks up specific ads by ID. " +
            "Returns the video URL, cover, brand, title, likes, CTR rank, " +
            "budget level, objective, industry, markets and landing page. " +
            "One row per ad.",
        docsUrl: "https://apify.com/khadinakbar/tiktok-ads-scraper",
        categories: ["tiktok"],
    },
    endpoint: "/khadinakbar/tiktok-ads-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~tiktok-ads-scraper/runs",
    },
    input: {
        schema: {
            body: zTiktokAdsScraperBody.extend({
                // the limiting knob, a RUN total ("How many ads to save"),
                // floored and capped at the published range 1..2000 so the
                // estimate is deducible (D25); default = the actor's
                // published default 50
                maxResults: zTiktokAdsScraperBody.shape.maxResults.unwrap()
                    .min(1).max(2000).default(50),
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
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                ad_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "ads",
                    // vendor charge event: "ad-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09 GOLD tier
                    consumes: { credit: "default", amount: 0.0014 },
                },
            },
        },
        /** maxResults caps the whole run; an ad-ID lookup returns at most
         *  one ad per ID. */
        estimate: ({ data }) => {
            const body = data.input.body;
            const ids = (body.adIds ?? []).length;
            return {
                counts: {
                    ad_scraped: ids > 0
                        ? Math.min(body.maxResults, ids)
                        : body.maxResults,
                },
            };
        },
    },
});
