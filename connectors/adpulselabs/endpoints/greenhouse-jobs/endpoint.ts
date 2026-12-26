import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zGreenhouseJobsQueryParams } from "./schema/inputs.ts";

/**
 * `GET /greenhouse/jobs` — search 191K+ hydrated Greenhouse jobs across
 * 5,640+ US & EU boards by company, `jobIds`, or globally. Flat PER_CALL:
 * $0.0005 per successful call; non-2xx is zero-billed.
 */
export default defineEndpoint({
    meta: {
        displayName: "Greenhouse Jobs Search",
        summary: "Search 191K+ Greenhouse jobs across 5,640+ boards by " +
            "company, job ID, or globally ($0.0005/call).",
        description: "Real-time Greenhouse boards API and global index " +
            "covering 191K+ hydrated jobs across 5,640+ US and EU boards " +
            "(refreshed every 2 hours). Query a single board by slug, " +
            "domain, or company name, check specific postings via `jobIds`, " +
            "or set `searchAllCompanies=true` to filter globally by title, " +
            "remote status, Y Combinator status (`ycOnly`), minimum USD " +
            "salary, and optional application form questions " +
            "(`includeQuestions=true`). Returns `{count, items[]}` with " +
            "official LinkedIn URLs, YC batches, and SEC tickers.",
        categories: ["jobs", "company-enrichment"],
        notes: [
            "Pass `company`, `jobIds`, or `searchAllCompanies=true`; " +
            "omitting all three returns HTTP 400 (free).",
            "Flat $0.0005 per successful call regardless of `maxItems` (up " +
            "to 500 items per call).",
        ],
    },
    request: { method: "GET", path: "/greenhouse/jobs" },
    input: { schema: { queryParams: zGreenhouseJobsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.0005 },
            label: "Greenhouse jobs query",
            description: "one Greenhouse jobs search (up to 500 postings)",
        },
    },
});
