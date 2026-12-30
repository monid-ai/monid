import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zFccFilingsQueryParams } from "./schema/inputs.ts";

/**
 * GET /fcc-filings — FCC filings search, $0.01 per call.
 *
 * Flat PER_CALL: an empty page is still a completed search and bills
 * the list price. Vendor non-2xx settles at zero (engine rule).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search FCC Filings",
        summary:
            "Search FCC ICFS, ECFS, and experimental-licence filings for satellite-to-phone operators.",
        description: "Search public FCC filings stored by FindSpaceMobile: " +
            "ICFS applications, ICFS pleadings, ECFS comments, and " +
            "experimental licences. Filter by keyword, company, filer, " +
            "source, and an inclusive filing-date window. Each page " +
            "returns up to 25 hits with id, title, url, officialUrl, " +
            "filedAt, filer, fileNumber, and company. Pass a hit's id to " +
            "findspacemobile#fcc-filing to read stored document text. A " +
            "filing is not a grant. For a company-wide FCC, ITU, " +
            "country-approval, and spectrum picture, use " +
            "findspacemobile#regulatory-profile.",
        docsUrl: "https://findspacemobile.com/fcc-filings",
        categories: ["government-data"],
        notes: [
            "$0.01 per call, including an empty page.",
            "limit is capped at 25 and defaults to 10. offset defaults to 0.",
            "company defaults to tracked. include_public_comments defaults " +
            "to false.",
            "filed_from after filed_to is a vendor 400 and is not charged.",
        ],
    },
    request: { method: "GET", path: "/fcc-filings" },
    input: {
        schema: {
            queryParams: zFccFilingsQueryParams.extend({
                company: zFccFilingsQueryParams.shape.company.unwrap()
                    .default("tracked"),
                include_public_comments: zFccFilingsQueryParams.shape
                    .include_public_comments.unwrap().default(false),
                limit: zFccFilingsQueryParams.shape.limit.unwrap().default(10),
                offset: zFccFilingsQueryParams.shape.offset.unwrap().default(0),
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
