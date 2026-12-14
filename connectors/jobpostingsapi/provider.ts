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
 * BILLING (design D26 / D27): the vendor's NATIVE credit pool
 * (`default` = JobPostings credits; https://jobpostingsapi.com/pricing,
 * verified 2026-12-10). Each metered endpoint states its own draw:
 *   - `v1/jobs/search`:        1 credit per returned job (`data: []` = 0)
 *   - `v1/companies/jobs`:     1 credit per returned job, plus a 5-credit
 *                              minimum only when `refresh=true` returns >= 1 job
 *   - `v1/jobs/detail`:        1 credit per resolved job record
 *   - `v1/tools/ats-detector`: FREE (0 credits)
 * USD conversion ($1.50/1k on the $9 Indie PAYG pack down to $0.25/1k on
 * Scale Sync) belongs to the broker rate card, not this provider.
 * Empty HTTP 200 responses and all non-2xx responses settle with zero usage.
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
            "Empty HTTP 200 responses (`data: []`) and all non-2xx responses " +
            "settle with zero usage; `detect-ats` is always free.",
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
        /** Native vendor credit pool (https://jobpostingsapi.com/pricing,
         *  verified 2026-12-10). Every metered endpoint states its own draw
         *  in JobPostings credits; USD conversion ($1.50/1k on $9 Indie PAYG
         *  down to $0.25/1k on Scale Sync) belongs to the broker rate card. */
        credits: { default: { label: "JobPostings credits" } },
        evidence: () => ({ counts: {} }),
    },
});
