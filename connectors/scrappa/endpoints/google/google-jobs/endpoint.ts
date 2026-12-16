import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zGoogleJobsQueryParams } from "./schema/inputs.ts";

/** GET /google/jobs — Google Jobs Search. */
export default defineEndpoint({
    meta: {
        displayName: "Google Jobs Search",
        summary:
            "Search job postings aggregated by Google Jobs: title, company, location, source and apply link.",
        description:
            "Search the job postings Google Jobs aggregates across employers and job boards and get them as JSON: position, title, company, location, the board it came via, extensions such as salary and schedule, detected posting age and employment type, a job_id, a share link and the apply link. Filter by date posted and job type, bias by location or search radius, and paginate with next_page_token. Suited to job market analysis, recruiting leads and job alerts. For one employer's own board use scrappa#indeed/jobs.",
        docsUrl: "https://scrappa.co/docs/google-jobs-api/google_jobs",
        categories: ["jobs"],
        notes: [
            "Pass `q`, a `next_page_token` or both; a call with neither is refused before the wire. Put the place in the query ('barista new york') or pass an encoded `uule`.",
            "`lrad` needs `uule`: the vendor refuses a radius without an encoded location with a 4xx. `next_page_token` must be a token copied from an earlier output.",
            "Whether an empty result is charged depends on the endpoint: this one answered an empty 200 at no charge when checked on 2026-12-08, and the X-Credits-Charged header settles the bill either way.",
        ],
    },
    request: { method: "GET", path: "/google/jobs" },
    input: {
        schema: {
            queryParams: z.union([
                zGoogleJobsQueryParams.required({ q: true }),
                zGoogleJobsQueryParams.required({ next_page_token: true }),
            ]).describe("Provide at least one of q or next_page_token."),
        },
    },
});
