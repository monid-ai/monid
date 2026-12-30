import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMonsterJobsScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/monster-jobs-scraper — Search Monster Jobs.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Monster Jobs",
        summary: "Monster.com job listings by keyword and location, or from " +
            "pasted search and job URLs, with full descriptions.",
        description:
            "Searches Monster.com (US) for a role or keyword in a city, state " +
            "or remote, or reads pasted Monster search and job-detail URLs, " +
            "and returns each job's title, company, location, salary, posting " +
            "date and full description. Filters for remote, job age and a " +
            "posted-since date. One row per job.",
        docsUrl: "https://apify.com/khadinakbar/monster-jobs-scraper",
        categories: ["jobs"],
        notes: [
            "enrichDetails (legacy re-fetch of detail pages) can add a " +
            "job-detail-enriched charge; it defaults off here and is not " +
            "needed for full descriptions.",
        ],
    },
    endpoint: "/khadinakbar/monster-jobs-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~monster-jobs-scraper/runs",
    },
    input: {
        schema: {
            body: zMonsterJobsScraperBody.extend({
                // the limiting knob (run total), floored and capped at the
                // binding so the estimate is deducible (D25); default 50 and
                // maximum 1000 are the actor's published values
                maxResults: zMonsterJobsScraperBody.shape.maxResults.unwrap()
                    .min(1).max(1000).default(50),
                // billed add-on: off unless asked
                enrichDetails: zMonsterJobsScraperBody.shape.enrichDetails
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
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-11-17 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                job_found: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "jobs",
                    // vendor charge event: "job-found"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-11-17 GOLD tier
                    consumes: { credit: "default", amount: 0.003 },
                },
                job_detail_enriched: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "detail-page enrichments",
                    description: "enrichDetails",
                    // vendor charge event: "job-detail-enriched"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-11-17 GOLD tier
                    consumes: { credit: "default", amount: 0.002 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            // "cap the number of Monster jobs returned and billed in one
            // run" — a run total; enrichment is bounded by the same jobs
            // (an upper bound: the field says search rows are not charged)
            return {
                counts: {
                    job_found: body.maxResults,
                    job_detail_enriched: body.enrichDetails
                        ? body.maxResults
                        : 0,
                },
            };
        },
        /** OVERRIDES the provider evidence: one job per delivered row, and
         *  the enrichment line only when the switch is on. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body ?? {};
            const enrich =
                utils.json.optionalGet(body, "$.enrichDetails") === true;
            return {
                counts: {
                    job_found: rows.length,
                    job_detail_enriched: enrich ? rows.length : 0,
                },
            };
        },
    },
});
