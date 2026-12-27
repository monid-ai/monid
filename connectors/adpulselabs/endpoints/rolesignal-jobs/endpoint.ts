import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRolesignalJobsQueryParams } from "./schema/inputs.ts";

/**
 * `GET /rolesignal/jobs` — auto-detect a company's ATS across 13 platforms
 * and return normalized open jobs with USD salary and tech signals. Flat
 * PER_CALL: $0.001 per successful call; non-2xx is zero-billed.
 */
export default defineEndpoint({
    meta: {
        displayName: "RoleSignal 13-ATS Jobs",
        summary: "Auto-detect a company's ATS across 13 platforms and " +
            "return normalized jobs with salary and tech stack ($0.001/call).",
        description: "Domain-list B2B hiring detector and job normalizer " +
            "spanning 13 ATS platforms (Ashby, Greenhouse, Lever, " +
            "SmartRecruiters, Workday, BambooHR, Recruitee, Workable, " +
            "Personio, Rippling, Gem, BreezyHR, and Teamtailor). Pass a " +
            "company domain, work email, career URL, or ATS slug to " +
            "resolve its live ATS board and fetch normalized open jobs " +
            "with parsed USD salaries, detected tech stack signals, and " +
            "optional keyword, remote, salary, and recency filters. For " +
            "cross-company global searches, use `adpulselabs#workday/jobs`, " +
            "`adpulselabs#greenhouse/jobs`, `adpulselabs#ashby/jobs`, or " +
            "`adpulselabs#lever/jobs`.",
        categories: ["jobs", "company-enrichment"],
        notes: [
            "Flat $0.001 per successful call regardless of `maxItems` (up " +
            "to 500 items per call).",
        ],
    },
    request: { method: "GET", path: "/rolesignal/jobs" },
    input: { schema: { queryParams: zRolesignalJobsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.001 },
            label: "RoleSignal company jobs lookup",
            description: "one 13-ATS company job lookup (up to 500 postings)",
        },
    },
});
