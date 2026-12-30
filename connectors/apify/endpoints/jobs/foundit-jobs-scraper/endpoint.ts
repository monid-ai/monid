import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zFounditJobsScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/foundit-jobs-scraper — Search Foundit Jobs.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Foundit Jobs",
        summary: "Foundit (Monster India) job listings in India, Singapore, " +
            "Malaysia and Indonesia with salary, skills, and applicants.",
        description:
            "Searches public Foundit job listings by keyword and location, " +
            "or reads Foundit job and search URLs, in India, Singapore, " +
            "Malaysia and Indonesia. Returns title, company, location, " +
            "salary range, experience, job type, skills, full description, " +
            "applicant count, recruiter, posting time and job URL, with " +
            "filters for salary, experience, posting age and job type. " +
            "One row per job.",
        docsUrl: "https://apify.com/khadinakbar/foundit-jobs-scraper",
        categories: ["jobs"],
        notes: [
            "maxResults is a run total shared across all keyword and " +
            "location searches; full job details are included in the job " +
            "price (the card's job-enriched event is published but not " +
            "charged).",
        ],
    },
    endpoint: "/khadinakbar/foundit-jobs-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~foundit-jobs-scraper/runs",
    },
    input: {
        schema: {
            body: zFounditJobsScraperBody.extend({
                // the limiting knob, floored and capped at the binding so the
                // estimate is deducible (D25); DEF 20 = published default,
                // CAP 2000 = published maximum
                maxResults: zFounditJobsScraperBody.shape.maxResults.unwrap()
                    .min(1).max(2000).default(20),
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
                    // vendor charge event: "actor-start"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-07 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                job_found: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "jobs",
                    // vendor charge event: "job-found"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-07 GOLD tier
                    consumes: { credit: "default", amount: 0.0015 },
                },
                job_enriched: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "detail enrichments",
                    description:
                        "published but not charged: full details are in the " +
                        "job price (event text, pricingInfo 2026-12-07)",
                    // vendor charge event: "job-enriched"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-07 GOLD tier
                    consumes: { credit: "default", amount: 0.005 },
                },
            },
        },
        /** "Stop after this many job records" (published text): a run
         *  total; job-enriched is "Not charged" (event text) → 0. */
        estimate: ({ data }) => {
            const body = data.input.body;
            return { counts: { job_found: body.maxResults, job_enriched: 0 } };
        },
        /** OVERRIDES the provider evidence (per-line story for this card). */
        evidence: ({ data }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            return { counts: { job_found: rows.length, job_enriched: 0 } };
        },
    },
});
