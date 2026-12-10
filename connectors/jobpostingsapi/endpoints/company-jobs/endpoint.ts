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
            "and settle 0 credits.",
            "`refresh=true` carries a 5-credit minimum, applied only when " +
            "at least one live job is returned (pricing verified 2026-12-10, " +
            "https://jobpostingsapi.com/pricing).",
        ],
    },
    endpoint: "/v1/companies/jobs",
    request: { method: "GET", path: "/v1/companies/{slug}/jobs" },
    // `limit` REQUIRED at the binding (design D25 — the mirror stays the
    // faithful vendor contract, optional there): it is the estimate's
    // whole basis, so the caller states it.
    input: {
        schema: {
            pathParams: zCompanyJobsPathParams,
            queryParams: zCompanyJobsQueryParams.required({ limit: true }),
        },
    },
    usage: {
        /** 1 credit per returned job + a 5-credit minimum only when
         *  `refresh=true` returns >= 1 job (verified 2026-12-10,
         *  https://jobpostingsapi.com/pricing). Empty results = 0. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                jobs: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "jobs",
                    description: "active company job postings returned",
                    consumes: { credit: "default", amount: 1 },
                },
                refresh_minimum_topup: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.CREDIT,
                    label: "refresh minimum top-up credits",
                    description:
                        "additional credits to reach the 5-credit minimum when refresh=true " +
                        "returns 1-4 active jobs (0 when refresh is false/omitted, when " +
                        ">=5 jobs are returned, or when 0 jobs are returned)",
                    consumes: { credit: "default", amount: 1 },
                },
            },
        },
        estimate: ({ data }) => {
            const limit = data.input.queryParams.limit;
            const isRefresh = data.input.queryParams.refresh === true;
            return {
                counts: {
                    jobs: limit,
                    refresh_minimum_topup: isRefresh
                        ? Math.max(0, 5 - limit)
                        : 0,
                },
            };
        },
        evidence: ({ data, utils }) => {
            const delivered = utils.json.optionalLen(data.output, "$.data") ??
                0;
            const isRefresh = data.input.queryParams?.refresh === true;
            return {
                counts: {
                    jobs: delivered,
                    refresh_minimum_topup: isRefresh && delivered > 0
                        ? Math.max(0, 5 - delivered)
                        : 0,
                },
            };
        },
    },
});
