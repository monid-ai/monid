import { defineProvider, presets } from "@shared/core";

/**
 * JobPostings API (jobpostingsapi.com) — structured job postings, company
 * hiring activity, and Applicant Tracking System (ATS) board detection across
 * 434 ATS platforms and corporate career portals (Greenhouse, Lever, Ashby,
 * Workday, SmartRecruiters, Rippling, Personio, Teamtailor, ClearCompany,
 * Oracle Recruiting Cloud, and direct employer boards).
 *
 * Four synchronous GET endpoints on `https://api.jobpostingsapi.com`
 * authenticated via the `x-api-key` header.
 *
 * BILLING (design D26 / D27): single US-dollar credit pool (`default`). Each
 * endpoint declares a `PER_UNIT` (`Unit.RESULT`) rate per call with results
 * and settles `0 | 1` via its own `usage.evidence` hook:
 *   - `v1/jobs/search`:        $0.0015 per non-empty search response
 *   - `v1/jobs/detail`:        $0.0010 per resolved job record
 *   - `v1/companies/jobs`:     $0.0015 per non-empty company jobs response
 *   - `v1/tools/ats-detector`: $0.0010 per positive ATS detection (`detected === true`)
 * Empty HTTP 200 responses (`data: []` or `data.detected === false`) record
 * `RESULT: 0` ($0 settled); non-2xx responses settle as provider errors with
 * zero usage.
 */
export default defineProvider({
    name: "jobpostingsapi",
    meta: {
        displayName: "JobPostings API",
        summary:
            "Real-time ATS job postings, company open roles, and career-board " +
            "detection across 434 ATS and employer career portals.",
        description:
            "Search and monitor active job postings across 434 Applicant " +
            "Tracking Systems and corporate career portals — including " +
            "Greenhouse, Lever, Ashby, Workday, SmartRecruiters, Rippling, " +
            "Personio, Teamtailor, and Oracle Recruiting Cloud — normalized " +
            "into a consistent JSON schema with direct employer apply URLs, " +
            "structured locations, work-arrangement flags (remote, hybrid, " +
            "onsite), seniority levels, extracted technical skills, and " +
            "annualized USD salary bounds.",
        homepageUrl: "https://jobpostingsapi.com",
        docsUrl: "https://jobpostingsapi.com/docs",
        categories: ["jobs", "company-enrichment"],
        notes: [
            "List endpoints (`/v1/jobs/search` and `/v1/companies/{slug}/jobs`) " +
            "return `meta.has_more` and `meta.next_cursor`; pass `cursor` on " +
            "subsequent requests (or 1-based `page`) to paginate up to 10,000 " +
            "records per query partition.",
            "Pass `include_attributed=false` when you only want direct-employer " +
            "ATS and corporate career-portal records marked " +
            "`redistribution_allowed: true`.",
            "Empty HTTP 200 responses (`data: []` or `data.detected: false`) " +
            "and all non-2xx responses settle with zero usage.",
        ],
    },
    auth: {
        inject: presets.auth.header("x-api-key"),
    },
    request: { baseUrl: "https://api.jobpostingsapi.com" },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    output: {
        fromError: ({ data, utils }) => {
            const msg = utils.json.optionalGet(data.output, "$.msg");
            const messageField = utils.json.optionalGet(
                data.output,
                "$.message",
            );
            const errorField = utils.json.optionalGet(data.output, "$.error");
            const text = typeof msg === "string" && msg !== ""
                ? msg
                : typeof messageField === "string" && messageField !== ""
                ? messageField
                : typeof errorField === "string" && errorField !== ""
                ? errorField
                : "JobPostings API error";
            return {
                message: text,
                ...(typeof errorField === "string" && errorField !== "" &&
                        errorField !== text
                    ? { error_code: errorField }
                    : {}),
                raw: data.output,
            };
        },
    },
    usage: {
        credits: { default: { label: "US dollars" } },
        estimate: () => ({ counts: { RESULT: 1 } }),
    },
});
