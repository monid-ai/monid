import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zJobsPipeExportEstimateBody } from "./schema/inputs.ts";

/** `POST /v1/jobs/export/estimate` — how many postings a search matches.
 *  Free. The answer loses what it says about the account: its balance and
 *  how many of the rows would be new to it. */
export default defineEndpoint({
    meta: {
        displayName: "Count Matching Jobs",
        summary: "Count the job postings a search matches, free.",
        description: "Count how many postings a job search matches, without " +
            "returning or charging for them. Returns rows (the count, " +
            "capped at max_rows 10,000), whether it is approximate, and " +
            "whether it was counted or taken from total_results. Supports " +
            "every /jobs/search filter. Suited for sizing a search before " +
            "paying for postings and for checking that a filter is not " +
            "too narrow. To fetch the postings, run the same filters on " +
            "jobspipe#jobs/search, charged per new posting.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/jobs-export",
        categories: ["jobs"],
        notes: [
            "Free.",
        ],
    },
    request: { method: "POST", path: "/jobs/export/estimate" },
    input: {
        schema: { body: zJobsPipeExportEstimateBody },
    },
    output: {
        /** The account's balance and how many rows would be new to it come
         *  out of the answer. */
        fromResponse: ({ data }) => {
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body)
            ) return body;
            return Object.fromEntries(
                Object.entries(body).filter(([key]) =>
                    ![
                        "balance",
                        "stops_at_balance",
                        "new_jobs_credits",
                        "new_jobs_credits_exact",
                    ].includes(key)
                ),
            );
        },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
