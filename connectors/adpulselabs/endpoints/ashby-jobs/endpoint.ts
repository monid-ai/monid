import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zAshbyJobsQueryParams } from "./schema/inputs.ts";

/**
 * `GET /ashby/jobs` — search 66.9K+ hydrated Ashby startup jobs across
 * 3,770+ boards by company or globally. Flat PER_CALL: $0.0005 per
 * successful call; non-2xx is zero-billed.
 */
export default defineEndpoint({
    meta: {
        displayName: "Ashby Jobs Search",
        summary: "Search 66.9K+ Ashby startup jobs across 3,770+ boards " +
            "(614 YC startups) by company or globally ($0.0005/call).",
        description: "Zero-browser Ashby boards API and global index " +
            "covering 66.9K+ hydrated jobs across 3,770+ startup boards " +
            "(including 614 Y Combinator companies, refreshed every 2 " +
            "hours). Query a single board by slug, domain, or company " +
            "name, or set `searchAllCompanies=true` to filter globally by " +
            "title, strictly remote status (excluding hybrid), equity " +
            "mentions (`hasEquity`), Y Combinator status (`ycOnly`), " +
            "minimum USD salary, and optional application form questions. " +
            "Returns `{count, items[]}` with dual-layer USD compensation, " +
            "official LinkedIn URLs, and SEC tickers.",
        categories: ["jobs", "company-enrichment"],
        notes: [
            "Pass either `company` or `searchAllCompanies=true`; omitting " +
            "both returns HTTP 400 (free).",
            "Flat $0.0005 per successful call regardless of `maxItems` (up " +
            "to 500 items per call).",
        ],
    },
    request: { method: "GET", path: "/ashby/jobs" },
    input: { schema: { queryParams: zAshbyJobsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.0005 },
            label: "Ashby jobs query",
            description: "one Ashby jobs search (up to 500 postings)",
        },
    },
});
