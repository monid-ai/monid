import { defineEndpoint } from "@shared/core";
import { zLinkedinJobsSearchQueryParams } from "./schema/inputs.ts";

/** GET /linkedin/jobs/search — LinkedIn Jobs Search. */
export default defineEndpoint({
    meta: {
        displayName: "LinkedIn Jobs Search",
        summary:
            "Search LinkedIn job postings indexed by Google and get title, link and snippet.",
        description:
            "Search for job postings on LinkedIn through Google's index and get the matches as JSON: position, title, link, displayed link, snippet with highlighted words, thumbnail and rich snippet fields such as company and location. Filter by recency, sort by date, set language and country and paginate. Suited to job alerts and hiring-signal research. For board-level aggregation use scrappa#google/jobs or scrappa#indeed/jobs.",
        docsUrl: "https://scrappa.co/docs/linkedin-api/linkedin_jobs_search",
        categories: ["linkedin", "jobs"],
        notes: [
            "Google serves at most about 100 results per query: `start` must be 100 or less and (`page` - 1) x `num` must be 100 or less. A deeper request answers 422 and is free.",
            "Pass `start` or `page`, not both. `num` is 1-20 results per page.",
        ],
    },
    request: { method: "GET", path: "/linkedin/jobs/search" },
    input: {
        schema: {
            queryParams: zLinkedinJobsSearchQueryParams,
        },
    },
});
