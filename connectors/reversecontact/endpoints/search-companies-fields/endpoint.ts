import { defineEndpoint, UsageModelKind } from "@shared/core";

/** GET /v2/search/companies/available-fields: the Company Search filter
 *  catalog, free. */
export default defineEndpoint({
    meta: {
        displayName: "Company Search Filter Catalog",
        summary: "Free: list every Company Search filter with its type, " +
            "description and allowed values.",
        description: "Return the catalog of every filter Company Search " +
            "accepts, in `data.fields`: name, type, description and, for " +
            "the closed vocabularies, the " +
            "allowed values. Reach for it once before building a " +
            "`reversecontact#v2/search/companies` query, so every filter " +
            "name and value is valid on the first try. Free.",
        docsUrl:
            "https://docs.reversecontact.com/endpoints/search-companies-available-fields",
        categories: ["company-enrichment"],
    },
    request: { method: "GET", path: "/v2/search/companies/available-fields" },
    usage: { model: { kind: UsageModelKind.FREE } },
});
