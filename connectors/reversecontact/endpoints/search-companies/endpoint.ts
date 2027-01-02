import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { DEFAULT_PER_PAGE } from "../../schema/common.ts";
import { zSearchOrganizationsBody } from "./schema/inputs.ts";

/** POST /v2/search/companies: structured Company Search, full
 *  company profiles, 1 credit per delivered company. */
export default defineEndpoint({
    meta: {
        displayName: "Search Companies",
        summary: "Find companies by industry, headcount, founding year and " +
            "headquarters; full company profiles back. 1 credit per " +
            "company delivered.",
        description: "Search the Reverse Contact company database " +
            "with structured filters and get full company profiles back, " +
            "up to 100 per page. Filter on name, domain, industry, " +
            "specialities, headcount range, founding year, follower count " +
            "and headquarters location. Filters are AND-combined and list " +
            "values OR-combined. Built for building target account lists " +
            "and market maps. `data.data` holds the companies, " +
            "`data.metadata.count` the number of companies on this page " +
            "and `data.metadata.nextCursor` the next page. For the total, " +
            "call `reversecontact#v2/search/companies/count` first, free; " +
            "pass the returned `id`s as `currentCompanyId` to " +
            "`reversecontact#v2/search/people` to find who works there. " +
            "1 credit per company delivered; an empty page costs " +
            "nothing.",
        docsUrl: "https://docs.reversecontact.com/endpoints/search-companies",
        categories: ["company-enrichment"],
        notes: [
            "At least one filter is required, and `maxDataAgeDate` cannot " +
            "be the only one (422).",
            "Pass `nextCursor` back unchanged with the same filters.",
            "Upstream checks that a full page (`perPage` credits) could be " +
            "paid before it runs; only delivered companies are billed.",
        ],
    },
    request: { method: "POST", path: "/v2/search/companies" },
    input: {
        schema: {
            body: zSearchOrganizationsBody.extend({
                perPage: zSearchOrganizationsBody.shape.perPage.unwrap()
                    .default(DEFAULT_PER_PAGE),
            }),
        },
    },
    timeouts: { requestMs: 40_000, runMs: 45_000 },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "companies delivered",
            description: "Reverse Contact credits as the receipt reports " +
                "them: 1 per company delivered",
        },
        estimate: ({ data }) => ({
            counts: { CREDIT: data.input.body.perPage },
        }),
    },
});
