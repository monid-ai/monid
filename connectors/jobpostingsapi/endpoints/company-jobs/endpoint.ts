import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import {
    zCompanyJobsPathParams,
    zCompanyJobsQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/companies/{slug}/jobs — List active job postings for a company. */
export default defineEndpoint({
    meta: {
        displayName: "List Company Open Jobs",
        summary:
            "List all active job postings for a company by its slug or domain, with optional live ATS board refresh.",
        description:
            "Retrieve active job postings for a target employer by company " +
            "slug or domain (e.g. `stripe`, `anthropic`), with optional " +
            "keyword, country, and remote filters plus conditional live ETag " +
            "refresh against supported ATS boards (Greenhouse, Lever, Ashby, " +
            "SmartRecruiters, Personio, Teamtailor).",
        docsUrl: "https://jobpostingsapi.com/docs/getcompanyjobs",
        categories: ["jobs", "company-enrichment"],
        notes: [
            "Companies with zero active postings return HTTP 200 `data: []` " +
            "and settle `RESULT: 0` ($0).",
        ],
    },
    endpoint: "/v1/companies/jobs",
    request: { method: "GET", path: "/v1/companies/{slug}/jobs" },
    input: {
        schema: {
            pathParams: zCompanyJobsPathParams,
            queryParams: zCompanyJobsQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "calls with results",
            description:
                "company job lookups that returned at least one active job posting",
            consumes: { credit: "default", amount: 0.0015 },
        },
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: (utils.json.optionalLen(data.output, "$.data") ?? 0) > 0
                    ? 1
                    : 0,
            },
        }),
    },
});
