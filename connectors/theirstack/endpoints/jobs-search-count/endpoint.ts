import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobSearchFilters } from "../../schema/job-search.ts";

/**
 * `POST /v1/jobs/search/count` — how many jobs, and how many companies,
 * match a job search, without returning any job.
 *
 * BILLED ONCE WHEN ANYTHING MATCHES. TheirStack charges 1 credit when at
 * least one job matches, whatever the total, and nothing when none does,
 * so the evidence is 1 when `total_jobs` is above zero and 0 otherwise.
 */
export default defineEndpoint({
    meta: {
        displayName: "Count Job Postings",
        summary:
            "Count the jobs and the companies that match a job search, without paying for the records.",
        description: "Count the job postings that match a job search, and " +
            "the companies they belong to, without returning any job. It " +
            "takes the same filters as `theirstack#v1/jobs/search`, so an " +
            "agent can size a market or check a filter before paying for " +
            "records. Answers `total_jobs` and `total_companies`. 1 credit " +
            "when at least one job matches, whatever the total; nothing " +
            "when none does.",
        docsUrl:
            "https://theirstack.com/en/docs/api-reference/jobs/count_jobs_v1",
        categories: ["jobs"],
        notes: [
            "The same filter rule as the job search applies: send a " +
            "posting-date or a company filter, or the call answers 422 and " +
            "charges nothing.",
        ],
    },
    request: { method: "POST", path: "/v1/jobs/search/count" },
    input: { schema: { body: zJobSearchFilters } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
            label: "count",
            description:
                "a count that matched at least one job (otherwise zero)",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const total = utils.json.optionalGet(data.output, "$.total_jobs");
            return {
                counts: {
                    RESULT: typeof total === "number" && total > 0 ? 1 : 0,
                },
            };
        },
    },
});
