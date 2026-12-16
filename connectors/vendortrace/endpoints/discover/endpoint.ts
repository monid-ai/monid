import { defineEndpoint } from "@shared/core";
import { zDiscoverQueryParams } from "./schema/inputs.ts";

/** GET /v1/discover — reverse lookup over the shared index. Inherits the
 *  provider's $0.02 non-empty page. */
export default defineEndpoint({
    meta: {
        displayName: "Find Companies by Signals",
        summary: "Build a prospect list from companies matching " +
            "technographics, hiring, adoption gaps and triggers.",
        description:
            "Find companies for an outbound segment in VendorTrace's " +
            "shared index of companies it has already read. $0.02 per " +
            "non-empty page of up to 100 companies; a filter set that " +
            "matches nothing is free. Combine filters: a vendor in " +
            "use with a minimum evidence strength, AI adoption, " +
            "hiring triggers and open roles, pricing motion and " +
            "enterprise tier, ad channels, trust center and status " +
            "page, AI-search readiness, site builder, online booking " +
            "and chat. Set a filter to false to find companies " +
            "observed without it. Rows come from stored reads, with " +
            "total_matches. Count first for free with " +
            "vendortrace#v1/discover/count. Will not: search by " +
            "company name, cover every company, or return contacts. " +
            "Next: vendortrace#v1/stack for an evidence-backed " +
            "read on each company you keep.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-enrichment"],
        notes: [
            "$0.02 per page that returns at least one company. A page " +
            "with no matches is free.",
            "A boolean filter set to true matches companies where the " +
            "signal was observed; false matches companies where it was " +
            "observed absent. A company whose signal has not been read " +
            "matches neither.",
            "Paging reaches a limited depth: when offset + limit goes " +
            "past it the API answers 422. Narrow the filters instead " +
            "of paging further.",
        ],
    },
    request: { method: "GET", path: "/v1/discover" },
    input: { schema: { queryParams: zDiscoverQueryParams } },
});
