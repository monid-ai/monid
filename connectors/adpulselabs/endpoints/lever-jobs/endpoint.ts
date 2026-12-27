import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLeverJobsQueryParams } from "./schema/inputs.ts";

/**
 * `GET /lever/jobs` — search 61.7K+ hydrated Lever jobs across 1,663 US &
 * EU boards (`1,591` US + `72` EU) by company, `jobIds`, or globally. Flat
 * PER_CALL: $0.0005 per successful call; non-2xx is zero-billed.
 */
export default defineEndpoint({
    meta: {
        displayName: "Lever Jobs Search",
        summary: "Search 61.7K+ US and EU Lever jobs across 1,663 boards " +
            "(89 YC startups) by company, job ID, or globally ($0.0005/call).",
        description: "Zero-browser Lever boards API and global index " +
            "covering 61.7K+ hydrated jobs across 1,663 US and EU boards " +
            "(1,591 US and 72 EU, refreshed every 2 hours). Query a single " +
            "board by slug, `eu:<slug>`, domain, or company name, check " +
            "specific postings via `jobIds`, or set " +
            "`searchAllCompanies=true` to filter globally by `boardRegion` " +
            "(`all`, `us`, `eu`), title, remote status, equity mentions " +
            "(`hasEquity`), Y Combinator status (`ycOnly`), minimum USD " +
            "salary, and optional `/apply` form questions " +
            "(`includeQuestions=true`). Returns `{count, items[]}` with " +
            "dual-layer USD compensation, official LinkedIn URLs, and SEC " +
            "tickers.",
        categories: ["jobs", "company-enrichment"],
        notes: [
            "Pass `company`, `jobIds`, or `searchAllCompanies=true`; " +
            "omitting all three returns HTTP 400 (free).",
            "Flat $0.0005 per successful call regardless of `maxItems` (up " +
            "to 500 items per call).",
        ],
    },
    request: { method: "GET", path: "/lever/jobs" },
    input: { schema: { queryParams: zLeverJobsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.0005 },
            label: "Lever jobs query",
            description: "one Lever jobs search (up to 500 postings)",
        },
    },
});
