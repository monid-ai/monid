import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zGetJobPathParams, zGetJobQueryParams } from "./schema/inputs.ts";

/** GET /v1/jobs/{id} — Retrieve a single job posting by id. */
export default defineEndpoint({
    meta: {
        displayName: "Get Job Posting by ID",
        summary:
            "Retrieve full details, description, skills, salary, and direct apply link for a job posting by ID.",
        description:
            "Fetch the complete normalized record for a single job posting — " +
            "including full description text, company metadata, ATS board " +
            "provenance, normalized location, extracted skills, compensation " +
            "bounds, and direct employer apply URL — using its canonical " +
            "`j_...` identifier from Search Job Postings or Company Open Jobs.",
        docsUrl: "https://jobpostingsapi.com/docs/getjobbyid",
        categories: ["jobs"],
        notes: [
            "Unknown or expired job IDs return HTTP 404 (`job_not_found`) " +
            "and settle with zero usage. A resolved record draws 1 credit " +
            "(verified 2026-12-10, https://jobpostingsapi.com/pricing).",
        ],
    },
    endpoint: "/v1/jobs/detail",
    request: { method: "GET", path: "/v1/jobs/{id}" },
    input: {
        schema: {
            pathParams: zGetJobPathParams,
            queryParams: zGetJobQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "job records",
            description: "lookups that returned a resolved job posting record",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const id = utils.json.optionalGet(data.output, "$.data.id");
            return {
                counts: {
                    RESULT: typeof id === "string" && id.length > 0 ? 1 : 0,
                },
            };
        },
    },
});
