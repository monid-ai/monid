import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPinterestProfileScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/pinterest-profile-scraper — Get Pinterest Profiles.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Pinterest Profiles",
        summary: "Scrape public Pinterest profiles: followers, pins, " +
            "boards, bio, website, verification and recent pins.",
        description:
            "Looks up public Pinterest profiles by username, @handle or " +
            "profile URL, without login. Returns follower and pin counts, " +
            "bio, website, verification, the profile's boards and its 25 " +
            "most recent pins. One row per profile; profiles that do not " +
            "exist are not billed.",
        docsUrl: "https://apify.com/khadinakbar/pinterest-profile-scraper",
        categories: ["pinterest", "influencers"],
    },
    endpoint: "/khadinakbar/pinterest-profile-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~pinterest-profile-scraper/runs",
    },
    input: {
        schema: {
            body: zPinterestProfileScraperBody.extend({
                // the limiting knob, a RUN total ("The run stops after
                // this many profiles"), floored and capped at the published
                // range 1..10000 so the estimate is deducible (D25);
                // default = the actor's published default 100
                maxItems: zPinterestProfileScraperBody.shape.maxItems
                    .unwrap().min(1).max(10000).default(100),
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
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-07 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                profile_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "profiles",
                    // vendor charge event: "profile-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-07 GOLD tier
                    consumes: { credit: "default", amount: 0.002 },
                },
            },
        },
        /** One row per requested profile (usernames + the single username
         *  field, merged), capped by maxItems for the whole run. */
        estimate: ({ data }) => {
            const body = data.input.body;
            const profiles = (body.usernames ?? []).length +
                (body.username ? 1 : 0);
            return {
                counts: { profile_scraped: Math.min(body.maxItems, profiles) },
            };
        },
    },
});
