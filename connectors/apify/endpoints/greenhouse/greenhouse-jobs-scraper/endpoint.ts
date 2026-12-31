import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zGreenhouseJobsScraperBody } from "./schema/inputs.ts";
import { zGreenhouseJobsScraperOutput } from "./schema/output.ts";

/**
 * brandofsacrifice/greenhouse-jobs-scraper — List Greenhouse & Lever Jobs.
 *
 * Pure data; async run lifecycle and single-metered evidence counting
 * inherit from the apify provider.
 */
export default defineEndpoint({
    meta: {
        displayName: "List Greenhouse & Lever Jobs",
        summary:
            "Extract live job postings, departments, locations, and direct apply URLs from Greenhouse and Lever career boards.",
        description:
            "Extracts structured job listings from public Greenhouse.io and Lever.co ATS career boards by company slug or URL. Returns job title, department or team, office/remote location, posting timestamp, and direct apply URL, with optional department and location filters.",
        docsUrl: "https://apify.com/brandofsacrifice/greenhouse-jobs-scraper",
        categories: ["jobs"],
        notes: [
            "Billing: one apify-actor-start event per run plus one result-item event per record returned.",
        ],
    },
    endpoint: "/brandofsacrifice/greenhouse-jobs-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/brandofsacrifice~greenhouse-jobs-scraper/runs",
    },
    input: {
        schema: {
            // Require maxJobs at the binding so the pre-run hold estimate is deducible (D25).
            body: zGreenhouseJobsScraperBody.required({
                maxJobs: true,
            }),
        },
    },
    output: { schema: zGreenhouseJobsScraperOutput },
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
