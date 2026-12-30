import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zJobsPipePlanBody } from "./schema/inputs.ts";

/** `POST /v1/jobs/plan` — the job searches that cover a plain-language
 *  request, as /jobs/search filters, without postings. Free. */
export default defineEndpoint({
    meta: {
        displayName: "Plan a Job Search",
        summary:
            "Turn a plain-language hiring question into ready-to-run job " +
            "search filters, free.",
        description:
            "Read a request such as 'senior backend engineer in Berlin, " +
            "visa sponsorship, hybrid ok' and plan the job searches that " +
            "cover it, without returning postings. Returns each search as " +
            "a set of /jobs/search filters with titles, places, " +
            "seniority, work arrangement and dates filled in, the intent " +
            "read from the request and notes on what could not be mapped. " +
            "Supports filters already decided, kept on every planned " +
            "search. Suited for agents that want to show or adjust the " +
            "filters before paying for postings. To run a planned search, " +
            "pass its filters (searches[].filters) as the body of " +
            "jobspipe#jobs/search.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/plan-search",
        categories: ["jobs"],
        notes: [
            "Free.",
        ],
    },
    request: { method: "POST", path: "/jobs/plan" },
    input: {
        schema: { body: zJobsPipePlanBody },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
