import { defineEndpoint } from "@shared/core";
import { zIndeedJobsQueryParams } from "./schema/inputs.ts";

/** GET /indeed/jobs — Indeed Jobs Search. */
export default defineEndpoint({
    meta: {
        displayName: "Indeed Jobs Search",
        summary:
            "Search Indeed for jobs by keyword and location with title, company, salary, type and posting date.",
        description:
            "Search Indeed job postings and get them as JSON: title, company, location, salary where shown, job attributes, the full description, publication date and the apply link, plus a pagination cursor and search metadata. Filter by location and radius (miles or kilometers), country, job type and sort by relevance or date, and continue with the cursor in the output. Works across Indeed's country sites. Suited to job market research, recruiting leads and job alerts. For Google's aggregation use scrappa#google/jobs.",
        docsUrl: "https://scrappa.co/docs/indeed-jobs-api/indeed_jobs",
        categories: ["jobs"],
        notes: [
            "`country` is a two-letter country code (`DE`, `US`). `radius_unit` is `MILES` or `KILOMETERS`.",
            "`limit` caps the jobs per page. For the next page pass the output's `data.pagination.next_cursor` as `cursor`; `has_more` says whether there is one.",
        ],
    },
    request: { method: "GET", path: "/indeed/jobs" },
    input: {
        schema: {
            queryParams: zIndeedJobsQueryParams,
        },
    },
});
