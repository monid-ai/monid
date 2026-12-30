import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zFilingsSearchQueryParams } from "./schema/inputs.ts";

/**
 * GET /filings — FCC filings search, $0.01 per call.
 *
 * Flat PER_CALL: an empty page is still a completed search and bills
 * the list price. Vendor non-2xx settles at zero (engine rule).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search FCC Filings",
        summary:
            "Search FCC ICFS and ECFS filings for satellite-to-phone operators.",
        description: "Search public FCC filings stored by FindSpaceMobile: " +
            "ICFS applications, ICFS pleadings, and ECFS comments, replies, " +
            "and ex partes. Filter by keyword, company or filer, and an " +
            "inclusive filing-date window. Each page returns up to 25 " +
            "hits with id, title, filer, company, filed date, source, " +
            "kind, status, docket or file number, and whether stored " +
            "document text exists. Pass a hit's id to " +
            "findspacemobile#filings/{id} to read that text. A filing is " +
            "not a grant. For a system-wide FCC, ITU, country-approval, " +
            "and spectrum picture, use findspacemobile#profiles.",
        docsUrl: "https://findspacemobile.com/fcc-filings",
        categories: ["government-data"],
        notes: [
            "$0.01 per call, including an empty page.",
            "pageSize is capped at 25. page is 1-indexed and defaults to 1.",
            "dateFrom after dateTo is a vendor 400 and is not charged.",
        ],
    },
    request: { method: "GET", path: "/filings" },
    input: {
        schema: {
            queryParams: zFilingsSearchQueryParams.extend({
                page: zFilingsSearchQueryParams.shape.page.unwrap().default(1),
                pageSize: zFilingsSearchQueryParams.shape.pageSize.unwrap()
                    .default(25),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "search",
            consumes: { credit: "default", amount: 0.01 },
            description: "flat fee per filings search, empty pages included",
        },
    },
});
