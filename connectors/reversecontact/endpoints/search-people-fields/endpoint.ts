import { defineEndpoint, UsageModelKind } from "@shared/core";

/** GET /v2/search/people/available-fields: the People Search filter
 *  catalog, free. */
export default defineEndpoint({
    meta: {
        displayName: "People Search Filter Catalog",
        summary: "Free: list every People Search filter with its type, " +
            "description and allowed values.",
        description: "Return the catalog of every filter People Search " +
            "accepts, in `data.fields`: name, type, description and, for " +
            "the closed vocabularies, " +
            "the allowed values. Reach for it once before " +
            "building a `reversecontact#v2/search/people` query, so every " +
            "filter name and value is valid on the first try; use " +
            "`reversecontact#v2/search/people/auto-completion-fields` to " +
            "complete one value. Free.",
        docsUrl:
            "https://docs.reversecontact.com/endpoints/search-people-available-fields",
        categories: ["people-enrichment"],
    },
    request: { method: "GET", path: "/v2/search/people/available-fields" },
    usage: { model: { kind: UsageModelKind.FREE } },
});
