import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zJobsPipeCompanySuggestQuery } from "./schema/inputs.ts";

/** `GET /v1/companies/suggest` — company candidates for the start of a
 *  name. Free. */
export default defineEndpoint({
    meta: {
        displayName: "Suggest Companies",
        summary:
            "Suggest companies for a typed name: keys, names and domains, " +
            "free.",
        description:
            "Autocomplete a company from the start of its name. Returns " +
            "the best candidates' company key, name, domain, open job " +
            "count, headquarters country and whether the profile is " +
            "verified. Supports a result limit. Suited for disambiguating " +
            "a name before a lookup, a company page or a job search by " +
            "company key. To look up the chosen company, pass a returned " +
            "key to jobspipe#companies/{key}.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/companies-suggest",
        categories: ["company-enrichment"],
        notes: [
            "Free.",
        ],
    },
    request: { method: "GET", path: "/companies/suggest" },
    input: {
        schema: { queryParams: zJobsPipeCompanySuggestQuery },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
