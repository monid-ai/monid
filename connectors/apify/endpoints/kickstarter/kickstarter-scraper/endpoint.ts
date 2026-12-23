import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zKickstarterScraperBody } from "./schema/inputs.ts";
import { zKickstarterScraperOutput } from "./schema/output.ts";

/**
 * fabrikit/kickstarter-scraper — Kickstarter projects.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Kickstarter Projects",
        summary:
            "Kickstarter projects by keyword, category, state and country: " +
            "goal, pledged, backers, percent funded, dates.",
        description:
            "Searches Kickstarter's project discovery and returns one row " +
            "per project: id, slug, name, blurb, URL, category and parent " +
            "category (with ids), project location, country, currency, " +
            "funding goal, amount pledged and its USD equivalent, backers " +
            "count, percent funded, state (live, successful, failed, " +
            "canceled, upcoming), staff-pick and spotlight flags, created, " +
            "launch, deadline and state-change timestamps, campaign length, " +
            "days left, image and video URL. Filters: keyword, top-level " +
            "categories or category ids, state, sort order (newest, most " +
            "funded, most backed, ending soon...), staff picks only, origin " +
            "countries, minimum percent funded and minimum backers. Minimal " +
            'input: query (e.g. "board game") or categories, and maxItems. ' +
            "Project-level data only: no reward tiers, comments or backer " +
            "identities.",
        docsUrl: "https://apify.com/fabrikit/kickstarter-scraper",
        categories: ["funding-data"],
        notes: [
            "Billing: one actor-start event per run plus one project-result " +
            "event per project returned.",
            'state defaults to "live"; pass "all" or "successful" for past ' +
            "campaigns.",
            "maxItems is the total cap for the run. One search yields up to " +
            "2,400 projects; larger runs are split by category and sort " +
            "order and de-duplicated.",
            "countries, minPercentFunded and minBackers filter while results " +
            "are read, so very narrow filters take more requests and can " +
            "return fewer rows than maxItems.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path
     *  (already lowercase); request.path carries the Store slug. */
    endpoint: "/fabrikit/kickstarter-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/fabrikit~kickstarter-scraper/runs",
    },
    // the actor's own published default run timeout exceeds the
    // provider's 300 s budget (defaultRunOptions.timeoutSecs, 2026-12-16)
    timeouts: { runMs: 3_600_000 },
    input: {
        schema: {
            body: zKickstarterScraperBody.extend({
                // the limiting knob (a total cap for the run), at the
                // actor's VERIFIED published default (50) so the estimate
                // is deducible (D25)
                maxItems: zKickstarterScraperBody.shape.maxItems
                    .unwrap().default(50),
            }),
        },
    },
    // Published dataset-item schema (design D29): passthrough
    // DOCUMENTATION — non-strict, all-optional ("required" stripped), so
    // catalogs and agents see the output shape while vendor drift can
    // never fail a paid run; the drift suite reports field changes.
    output: { schema: zKickstarterScraperOutput },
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
                    // vendor charge event: "apify-actor-start" (one event up
                    // to 1 GB; the default run memory is 512 MB)
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.00005 },
                },
                project_result: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "projects",
                    // vendor charge event: "project-result"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.0007 },
                },
            },
        },
        // every pushed row is one charged project (fabrikit source,
        // 2026-12-16): the provider's generic evidence counts them
        estimate: ({ data }) => ({
            counts: { project_result: data.input.body.maxItems },
        }),
    },
});
