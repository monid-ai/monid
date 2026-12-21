import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSearchOrganizationsCountBody } from "./schema/inputs.ts";

/** POST /v2/search/companies/count: the size of an Organization
 *  Search, free. */
export default defineEndpoint({
    meta: {
        displayName: "Count Companies",
        summary: "Free: count the companies matching Company Search filters, " +
            "to size a market before paying for pages.",
        description: "Count the companies matching a set of " +
            "Company Search filters without returning any profile. " +
            "Takes exactly the filters of " +
            "`reversecontact#v2/search/companies`, without `cursor` " +
            "or `perPage`, and returns `data.count`. Use it to size a " +
            "market or tighten filters before running the paid search. " +
            "Free.",
        docsUrl:
            "https://docs.reversecontact.com/endpoints/search-companies-count",
        categories: ["company-enrichment"],
        notes: [
            "At least one filter is required, and `maxDataAgeDate` cannot " +
            "be the only one (422).",
        ],
    },
    request: { method: "POST", path: "/v2/search/companies/count" },
    input: { schema: { body: zSearchOrganizationsCountBody } },
    timeouts: { requestMs: 40_000, runMs: 45_000 },
    usage: { model: { kind: UsageModelKind.FREE } },
});
