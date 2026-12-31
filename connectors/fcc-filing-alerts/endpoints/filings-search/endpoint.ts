import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zFilingsSearchQueryParams } from "./schema/inputs.ts";

/**
 * GET /filings/search — FCC filings search across all tracked companies,
 * $0.01 per successful call.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search FCC Filings",
        summary:
            "Search stored FCC ICFS, ECFS, and experimental filings across satellite and telecom companies.",
        description:
            "Search public FCC filings stored by FCC Filing Alerts across " +
            "all tracked satellite and telecom operators: ICFS applications, " +
            "ICFS pleadings, ECFS comments, and experimental ELS filings. " +
            "Filter by keyword, company, docket or file number, filer, " +
            "source system, and an inclusive filing-date window. Each page " +
            "returns up to 25 filing metadata records with id, title, url, " +
            "officialUrl, filedAt, filer, fileNumber, docketNumbers, source, " +
            "status, company, companies, and documentCount. Pass a hit's id " +
            "to `fcc-filing-alerts#filings/{id}` to read stored document " +
            "text. A filing is not a grant.",
        docsUrl: "https://fccfilingalerts.com",
        categories: ["government-data"],
        notes: [
            "$0.01 per successful (2xx) search, including empty pages.",
            "limit defaults to 10 and is capped at 25. offset defaults to 0.",
            "include_public_comments defaults to false.",
            "filed_from after filed_to returns 400 and is not charged.",
        ],
    },
    endpoint: "/filings/search",
    request: { method: "GET", path: "/filings/search" },
    input: {
        schema: {
            queryParams: zFilingsSearchQueryParams.extend({
                include_public_comments: zFilingsSearchQueryParams.shape
                    .include_public_comments.unwrap().default(false),
                limit: zFilingsSearchQueryParams.shape.limit.unwrap().default(
                    10,
                ),
                offset: zFilingsSearchQueryParams.shape.offset.unwrap().default(
                    0,
                ),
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
