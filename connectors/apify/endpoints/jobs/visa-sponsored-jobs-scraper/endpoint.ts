import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zVisaSponsoredJobsScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/visa-sponsored-jobs-scraper — Search Visa Sponsorship Jobs.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Visa Sponsorship Jobs",
        summary: "Visa-sponsored jobs abroad from relocation boards and " +
            "employer career pages, with sponsor-register and salary checks.",
        description: "Collects jobs abroad that offer visa sponsorship from " +
            "relocation job boards, employer career boards and a public job " +
            "search, filtered by keywords, countries, role and seniority. " +
            "Each job carries quoted visa evidence, UK, Dutch and Canadian " +
            "sponsor-register matches, a salary check against visa minimums, " +
            "a sponsorship score and the apply link. One row per job.",
        docsUrl: "https://apify.com/khadinakbar/visa-sponsored-jobs-scraper",
        categories: ["jobs"],
        notes: [
            "aiFitCheck and resumeMatch each add a separate charge per job " +
            "that got an AI result; both are off unless asked.",
        ],
    },
    endpoint: "/khadinakbar/visa-sponsored-jobs-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~visa-sponsored-jobs-scraper/runs",
    },
    input: {
        schema: {
            body: zVisaSponsoredJobsScraperBody.extend({
                // the limiting knob, floored and capped at the binding so the
                // estimate is deducible (D25); DEF 50 = published default,
                // CAP 2000 = published maximum
                maxResults: zVisaSponsoredJobsScraperBody.shape.maxResults
                    .unwrap().min(1).max(2000).default(50),
                // the AI add-ons stay off unless asked
                aiFitCheck: zVisaSponsoredJobsScraperBody.shape.aiFitCheck
                    .unwrap().default(false),
                resumeMatch: zVisaSponsoredJobsScraperBody.shape.resumeMatch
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
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-18 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                job_found: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "jobs",
                    // vendor charge event: "job-found"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-18 GOLD tier
                    consumes: { credit: "default", amount: 0.00048 },
                },
                job_fit_scored: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "AI fit checks",
                    description: "aiFitCheck",
                    // vendor charge event: "job-fit-scored"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-18 GOLD tier
                    consumes: { credit: "default", amount: 0.002 },
                },
                resume_matched: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "resume matches",
                    description: "resumeMatch",
                    // vendor charge event: "resume-matched"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-18 GOLD tier
                    consumes: { credit: "default", amount: 0.002 },
                },
            },
        },
        /** "Most jobs to return this run" (published text): a run total.
         *  Each AI add-on fires at most once per returned job, so it is
         *  estimated at the job count when on, else 0. */
        estimate: ({ data }) => {
            const body = data.input.body;
            const jobs = body.maxResults;
            return {
                counts: {
                    job_found: jobs,
                    job_fit_scored: body.aiFitCheck ? jobs : 0,
                    resume_matched: body.resumeMatch ? jobs : 0,
                },
            };
        },
        /** OVERRIDES the provider evidence (per-line story for this card):
         *  an AI add-on is charged only for jobs that got a result, which
         *  the row carries as aiFit / resumeMatch (published field text). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const fit = rows.filter((row) => {
                const value = utils.json.optionalGet(row, "$.aiFit");
                return value !== undefined && value !== null;
            }).length;
            const matched = rows.filter((row) => {
                const value = utils.json.optionalGet(row, "$.resumeMatch");
                return value !== undefined && value !== null;
            }).length;
            return {
                counts: {
                    job_found: rows.length,
                    job_fit_scored: fit,
                    resume_matched: matched,
                },
            };
        },
    },
});
