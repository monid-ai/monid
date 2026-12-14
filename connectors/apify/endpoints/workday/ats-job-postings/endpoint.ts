import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zAtsJobPostingsBody } from "./schema/inputs.ts";
import { zAtsJobPostingsOutput } from "./schema/output.ts";

/**
 * AdmiralCapy/ats-job-postings — Open jobs from ATS job boards.
 *
 * PURE DATA: the async lifecycle, the error digestion and the generic
 * evidence are inherited from the apify provider; the actor id is baked
 * into the start path (owner/name -> owner~name).
 *
 * Billing: the actor publishes the one-time `apify-actor-start` event and
 * the primary `job` event, charged once per job row. Rates are the
 * Business-tier (GOLD) prices read from
 * `GET /v2/acts/AdmiralCapy~ats-job-postings` pricingInfos on 2026-12-07.
 */
export default defineEndpoint({
    meta: {
        displayName: "ATS Job Postings",
        summary: "Open jobs from Greenhouse, Lever and Ashby boards, one " +
            "clean row per job.",
        description: "Takes company names, websites or job board links and " +
            "returns every open job they post on Greenhouse, Lever or " +
            "Ashby: title, department, location, remote flag, salary when " +
            "published, job and apply URLs, and the company domain on " +
            "every row. With Only new jobs, a job is charged once.",
        docsUrl: "https://apify.com/admiralcapy/ats-job-postings",
        categories: ["jobs"],
        notes: [
            "Every dataset row is one job and bills; the per-company " +
            "report sits in the key-value store and is free.",
            "A job already delivered in an earlier run with Only new jobs " +
            "is not returned and not charged.",
        ],
    },
    endpoint: "/admiralcapy/ats-job-postings",
    request: {
        method: "POST",
        path: "/v2/acts/AdmiralCapy~ats-job-postings/runs",
    },
    input: {
        schema: {
            body: zAtsJobPostingsBody.required({ companies: true }),
        },
    },
    output: { schema: zAtsJobPostingsOutput },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "base fee",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-07
                    consumes: { credit: "default", amount: 0.00005 },
                },
                job: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "jobs",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-07
                    consumes: { credit: "default", amount: 0.002 },
                },
            },
        },
        // The job count is known only after the run.
        estimate: () => ({ counts: { job: 0 } }),
    },
});
