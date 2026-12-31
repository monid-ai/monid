import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSearchSuggestBody } from "./schema/inputs.ts";

/** POST /search/suggest: exact values for the search filters (free). */
export default defineEndpoint({
    meta: {
        displayName: "Suggest Filter Values",
        summary:
            "Get the exact location, job title, industry, keyword or technology values the search filters take. Free.",
        description:
            "The first letters of a word in, the matching filter values out, best first. Pass a row's value, as it is, to the filter of the same kind in getprospect#people/search, getprospect#people/count or getprospect#companies/search. Technologies are filtered by id, which only this endpoint gives. Free.",
        docsUrl: "https://getprospect.com/api-docs/search-suggestions",
        categories: ["people-enrichment", "company-enrichment"],
    },
    request: { method: "POST", path: "/search/suggest" },
    input: { schema: { body: zSearchSuggestBody } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
