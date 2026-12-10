import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSearchJobsQueryParams } from "./schema/inputs.ts";

/** GET /v1/jobs/search — Search active ATS & corporate job postings. */
export default defineEndpoint({
    meta: {
        displayName: "Search Job Postings",
        summary:
            "Search active job postings across 434 ATS and corporate career portals with structured filters.",
        description:
            "Query active job postings across 434 Applicant Tracking Systems " +
            "and employer career portals by keyword or boolean expression, " +
            "company name/domain, ATS platform, country/city, remote status, " +
            "seniority, skill tags, minimum USD salary, and posting date. " +
            "Returns normalized job records with direct employer apply URLs " +
            "and cursor pagination.",
        docsUrl: "https://jobpostingsapi.com/docs/searchjobs",
        categories: ["jobs"],
        notes: [
            "Returns up to 100 job postings per call (`limit`, default 20) " +
            "with `meta.next_cursor` for deterministic pagination.",
            "An HTTP 200 response with `data: []` settles `RESULT: 0` (0 credits).",
            "Pass `include_attributed=false` when you only want direct-employer " +
            "ATS and corporate career-portal records marked " +
            "`redistribution_allowed: true`.",
        ],
    },
    request: { method: "GET", path: "/v1/jobs/search" },
    // `limit` REQUIRED at the binding (design D25 — the mirror stays the
    // faithful vendor contract, optional there): it is the estimate's
    // whole basis, so the caller states it.
    input: {
        schema: {
            queryParams: zSearchJobsQueryParams.required({ limit: true }),
        },
    },
    usage: {
        /** 1 JobPostings credit per returned job record (pricing verified
         *  2026-12-10, https://jobpostingsapi.com/pricing); `data: []` = 0. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "jobs",
            description: "active job postings returned",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.queryParams.limit },
        }),
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.optionalLen(data.output, "$.data") ?? 0,
            },
        }),
    },
});
