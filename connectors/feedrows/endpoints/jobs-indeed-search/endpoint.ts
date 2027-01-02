import { defineEndpoint } from "@shared/core";
import { zAnswer, zJobsIndeedSearchPage } from "../../schema/outputs.ts";
import { zJobsIndeedSearchQueryParams } from "./schema/inputs.ts";

/** GET /jobs/indeed/search
 *  One FeedRows credit for a page with rows, none for an empty one
 *  (provider.ts, BILLING). */
export default defineEndpoint({
    meta: {
        displayName: "Search Indeed Jobs",
        summary:
            "Search Indeed in 62 countries, with full job descriptions and pay.",
        description:
            "Returns one page of an Indeed job search, up to 50 jobs, each " +
            "with its full description as text, pay (the employer's or " +
            "Indeed's estimate), job types, benefits, the company's rating and " +
            "details, and the apply link. Works on Indeed's 62 country sites; " +
            "filter by distance, one job type, remote, and how recently " +
            "posted, down to hours. The full text is in the list, so no second " +
            "call per job is needed. Use it for hiring signals, salary " +
            "research and job matching. For Naukri, India's own job board, use " +
            "feedrows#jobs/naukri/search.",
        docsUrl: "https://feedrows.com/openapi.json",
        categories: ["jobs"],
        notes: [
            "Give keywords, location or url for the first page, then cursor " +
            "alone: it carries the whole search.",
        ],
    },
    request: { method: "GET", path: "/jobs/indeed/search" },
    input: { schema: { queryParams: zJobsIndeedSearchQueryParams } },
    output: { schema: zAnswer(zJobsIndeedSearchPage) },
});
