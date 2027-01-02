import { defineEndpoint } from "@shared/core";
import { zAnswer, zJobsNaukriSearchPage } from "../../schema/outputs.ts";
import { zJobsNaukriSearchQueryParams } from "./schema/inputs.ts";

/** GET /jobs/naukri/search
 *  One FeedRows credit for a page with rows, none for an empty one
 *  (provider.ts, BILLING). */
export default defineEndpoint({
    meta: {
        displayName: "Search Naukri Jobs (India)",
        summary:
            "Search job listings in India on Naukri, with salary, experience " +
            "and skills.",
        description:
            "Returns one page of a Naukri job search (India), up to 100 jobs, " +
            "with the total found. Each job has its title, company, company " +
            "rating, locations, experience asked for, salary when shown, work " +
            "mode, skills, a short description, the posted date and its link. " +
            "Filter by years of experience, how recently posted, work mode, " +
            "salary band in lakhs, and whether a company or a consultant " +
            "posted it. Use it for hiring and salary research in India; for " +
            "other countries use feedrows#jobs/indeed/search.",
        docsUrl: "https://feedrows.com/openapi.json",
        categories: ["jobs"],
        notes: [
            "Give keywords, location or url for the first page, then cursor " +
            "alone: it carries the whole search.",
            "The description is the short text of the list, not the full " +
            "posting.",
        ],
    },
    request: { method: "GET", path: "/jobs/naukri/search" },
    input: { schema: { queryParams: zJobsNaukriSearchQueryParams } },
    output: { schema: zAnswer(zJobsNaukriSearchPage) },
});
