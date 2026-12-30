import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTiktokShopCreatorsScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/tiktok-shop-creators-scraper — Find TikTok Shop Creators.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Find TikTok Shop Creators",
        summary: "TikTok Shop creators and affiliates by niche keyword or " +
            "username, with audience, showcase products, and units sold.",
        description:
            "Finds TikTok creators who sell through TikTok Shop by niche " +
            "keyword (shop-tagged videos and account search) or checks known " +
            "usernames. Returns audience and engagement, bio contacts, and " +
            "the public showcase products with price, rating and units sold, " +
            "plus totals and estimated sales value. Filters and ranks by " +
            "sales, followers, price, or rating. One row per creator.",
        docsUrl: "https://apify.com/khadinakbar/tiktok-shop-creators-scraper",
        categories: ["tiktok-shop", "influencers"],
        notes: [
            "Every profile checked for a showcase is billed (maxProfilesScanned " +
            "is the cost guard), even when a later filter drops it; saved " +
            "creators are billed again as creator rows.",
            "enrichProfiles, onlyWithEmail, and every creatorUsernames entry " +
            "add a profile-enriched charge per lookup; onlyWithEmail looks " +
            "up every candidate before the email cut.",
        ],
    },
    endpoint: "/khadinakbar/tiktok-shop-creators-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~tiktok-shop-creators-scraper/runs",
    },
    input: {
        schema: {
            body: zTiktokShopCreatorsScraperBody.extend({
                // the limiting knobs, floored and capped at the binding so
                // the estimate is deducible (D25):
                // per-query scan cap — DEF 50 = published default, CAP 1000
                // (published maximum 10000)
                maxProfilesPerQuery: zTiktokShopCreatorsScraperBody.shape
                    .maxProfilesPerQuery
                    .unwrap().min(1).max(1000).default(50),
                // per-query page safety cap — DEF 10 = published default,
                // CAP 100 (published maximum 500)
                maxPagesPerQuery: zTiktokShopCreatorsScraperBody.shape
                    .maxPagesPerQuery
                    .unwrap().min(1).max(100).default(10),
                // run-wide showcase-check cap (the main billing guard) —
                // DEF 100 (published default 500, held to 100), CAP 1000
                // (published maximum 50000)
                maxProfilesScanned: zTiktokShopCreatorsScraperBody.shape
                    .maxProfilesScanned
                    .unwrap().min(1).max(1000).default(100),
                // run-wide saved-creator cap — DEF 50 = published default,
                // CAP 1000 (published maximum 50000)
                maxTotalCreators: zTiktokShopCreatorsScraperBody.shape
                    .maxTotalCreators
                    .unwrap().min(1).max(1000).default(50),
                // the enrichment add-ons stay off unless asked
                enrichProfiles: zTiktokShopCreatorsScraperBody.shape
                    .enrichProfiles
                    .unwrap().default(false),
                onlyWithEmail: zTiktokShopCreatorsScraperBody.shape
                    .onlyWithEmail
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
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-25 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                showcase_checked: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "showcase checks",
                    description: "every profile checked for a Shop showcase",
                    // vendor charge event: "showcase-checked"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-25 GOLD tier
                    consumes: { credit: "default", amount: 0.0025 },
                },
                creator_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "creators",
                    // vendor charge event: "creator-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-25 GOLD tier
                    consumes: { credit: "default", amount: 0.004 },
                },
                profile_enriched: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "profile lookups",
                    description: "enrichProfiles / onlyWithEmail, and every " +
                        "creatorUsernames entry",
                    // vendor charge event: "profile-enriched"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-25 GOLD tier
                    consumes: { credit: "default", amount: 0.005 },
                },
            },
        },
        /** Profiles found = queries × maxProfilesPerQuery ("cap how many
         *  ... profiles are inspected for each query") + creatorUsernames;
         *  checks are capped run-wide by maxProfilesScanned ("cap public
         *  showcase checks across the whole run"); saved creators by
         *  maxTotalCreators ("across all queries"). Lookups: each username
         *  always ("charged as the profile-enriched event"); enrichProfiles
         *  adds the kept creators; onlyWithEmail looks up every candidate. */
        estimate: ({ data }) => {
            const body = data.input.body;
            const usernames = (body.creatorUsernames ?? []).length;
            const found = (body.searchQueries ?? []).length *
                    body.maxProfilesPerQuery + usernames;
            const checks = Math.min(body.maxProfilesScanned, found);
            const creators = Math.min(body.maxTotalCreators, checks);
            const enriched = body.onlyWithEmail
                ? Math.max(checks, usernames)
                : body.enrichProfiles
                ? creators + usernames
                : usernames;
            return {
                counts: {
                    showcase_checked: checks,
                    creator_scraped: creators,
                    profile_enriched: enriched,
                },
            };
        },
        /** OVERRIDES the provider evidence (per-line story for this card).
         *  Only saved creators are visible: each was showcase-checked, so
         *  checks are counted at the saved-row floor; an enriched row
         *  carries isShopSeller / accountCreatedAt (published field list). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const enriched = rows.filter((row) =>
                utils.json.optionalGet(row, "$.isShopSeller") !== undefined ||
                utils.json.optionalGet(row, "$.accountCreatedAt") !== undefined
            ).length;
            return {
                counts: {
                    showcase_checked: rows.length,
                    creator_scraped: rows.length,
                    profile_enriched: enriched,
                },
            };
        },
    },
});
