import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zJobsPipeLivenessQuery } from "./schema/inputs.ts";

/** `GET /v1/apply/liveness` — whether a posting still takes applications,
 *  asked of its own board or ATS. Free. */
export default defineEndpoint({
    meta: {
        displayName: "Check Posting Is Open",
        summary: "Check whether a job posting is still open, free.",
        description: "Ask a posting's own board or applicant tracking system " +
            "whether the job still takes applications. Returns open, " +
            "closed or unknown with the ATS it runs on. Supports reading " +
            "a Greenhouse board's job data or its job page. Suited for " +
            "dropping dead postings before applying or sending them to a " +
            "candidate. To read the form of an open posting, use " +
            "jobspipe#apply/form.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/apply",
        categories: ["jobs"],
        notes: [
            "Free.",
        ],
    },
    request: { method: "GET", path: "/apply/liveness" },
    input: {
        schema: { queryParams: zJobsPipeLivenessQuery },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
