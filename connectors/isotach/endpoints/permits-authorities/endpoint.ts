import { defineEndpoint } from "@shared/core";
import { zPermitsAuthoritiesQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Find Permitting Authorities",
        summary:
            "Identify the municipal or county offices that issue permits for a US place.",
        description:
            "Look up the permitting authorities covering a coordinate (`lat`/`lng`), state, `county_fips`, or `parcel_id`, including office identifiers and permit programs. Useful before filtering `isotach#v1/permits/search` or `isotach#v1/permits/changes` by `authority_id`.",
        docsUrl: "https://docs.isotach.ai/reference/permits",
        categories: ["property-data", "government-data"],
    },
    request: { method: "GET", path: "/v1/permits/authorities" },
    input: {
        schema: {
            queryParams: zPermitsAuthoritiesQueryParams,
        },
    },
});
