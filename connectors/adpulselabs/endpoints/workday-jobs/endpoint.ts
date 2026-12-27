import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zWorkdayJobsQueryParams } from "./schema/inputs.ts";

/**
 * `GET /workday/jobs` — search 380K+ live Workday jobs across 2,687
 * portals by company or globally (`searchAllCompanies=true`). Flat
 * PER_CALL: $0.001 per successful call; non-2xx is zero-billed.
 */
export default defineEndpoint({
    meta: {
        displayName: "Workday Jobs Search",
        summary: "Search 380K+ Workday jobs across 2,687 portals by " +
            "company or globally ($0.001/call).",
        description: "Zero-browser Workday careers API covering 380K+ live " +
            "jobs across 2,687 Workday portals (1,471 employers, rolling " +
            "detail hydration every 2-6 hours). Search a single employer " +
            "by name, domain, or " +
            "Workday URL, or set `searchAllCompanies=true` to query the full " +
            "indexed corpus with keyword, title, location, remote, minimum " +
            "USD salary, tech-signal (`mustMentionTech`), and recency " +
            "filters. Returns `{count, items[]}` with parsed compensation, " +
            "tech signals, and SEC/Wikidata firmographics.",
        categories: ["jobs", "company-enrichment"],
        notes: [
            "Pass either `company` or `searchAllCompanies=true`; omitting " +
            "both returns HTTP 400 (free).",
            "Flat $0.001 per successful call regardless of `maxItems` (up " +
            "to 500 items per call).",
        ],
    },
    request: { method: "GET", path: "/workday/jobs" },
    input: { schema: { queryParams: zWorkdayJobsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.001 },
            label: "Workday jobs query",
            description: "one Workday jobs search (up to 500 postings)",
        },
    },
});
