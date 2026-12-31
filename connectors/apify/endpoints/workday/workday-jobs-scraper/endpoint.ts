import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zWorkdayJobsScraperBody } from "./schema/inputs.ts";
import { zWorkdayJobsScraperOutput } from "./schema/output.ts";

/**
 * brandofsacrifice/workday-jobs-scraper — List Workday, Ashby & SmartRecruiters Jobs.
 *
 * Pure data; async run lifecycle and single-metered evidence counting
 * inherit from the apify provider.
 */
export default defineEndpoint({
    meta: {
        displayName: "List Workday, Ashby & SmartRecruiters Jobs",
        summary:
            "Extract job listings, locations, departments, and published compensation from Workday, Ashby, and SmartRecruiters.",
        description:
            "Extracts structured job postings from Workday CXS tenants, AshbyHQ boards, and SmartRecruiters career portals by organization slug, tenant spec, or URL. Returns job title, location, department, published salary summary where available, posting date, and apply URL.",
        docsUrl: "https://apify.com/brandofsacrifice/workday-jobs-scraper",
        categories: ["jobs", "compensation"],
        notes: [
            "Billing: one apify-actor-start event per run plus one result-item event per record returned.",
        ],
    },
    endpoint: "/brandofsacrifice/workday-jobs-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/brandofsacrifice~workday-jobs-scraper/runs",
    },
    input: {
        schema: {
            // Require maxJobs at the binding so the pre-run hold estimate is deducible (D25).
            body: zWorkdayJobsScraperBody.required({
                maxJobs: true,
            }),
        },
    },
    output: { schema: zWorkdayJobsScraperOutput },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start" (Business/GOLD tier)
                    consumes: { credit: "default", amount: 0.00005 },
                },
                result_item: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "jobs",
                    // vendor charge event: "result-item" (Business/GOLD tier)
                    consumes: { credit: "default", amount: 0.00105 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            return {
                counts: {
                    result_item: body.maxJobs,
                },
            };
        },
    },
});
