import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSearchPeopleAutocompleteBody } from "./schema/inputs.ts";

/** POST /v2/search/people/auto-completion-fields: the exact filter values
 *  People Search accepts, free. Agents use it to turn a loose word into a
 *  valid value before searching, so the paid search does not fail on a
 *  value outside the closed vocabulary. */
export default defineEndpoint({
    meta: {
        displayName: "Autocomplete People Search Filters",
        summary: "Free: turn a word into the exact value a People Search " +
            "filter accepts (industry, country, region, title, company, " +
            "school, skill, language).",
        description: "Complete a People Search filter value from a few " +
            "characters and get the exact values the search accepts, best " +
            "first, each as `{value, label}`: send `value` in the filter, " +
            "show `label`. Covers skills, languages, job titles (current " +
            "or past), company names (current or past), schools, cities, " +
            "regions, and the closed lists industry, countryCode (FR, " +
            "DE...) and area (DACH, Nordics...). Reach for it before " +
            "`reversecontact#v2/search/people` or its free count whenever " +
            "the user's words may not match a filter value exactly, e.g. " +
            "'software' to 'Software Development'. Results are in " +
            "`data.completions`. Free.",
        docsUrl:
            "https://docs.reversecontact.com/endpoints/search-people-auto-completion-fields",
        categories: ["people-enrichment"],
        notes: [
            "Where a value goes in `reversecontact#v2/search/people`: " +
            "`industry` in `currentCompanyIndustry` or " +
            "`companyIndustry`; `countryCode`, `area`, `region` and " +
            "`city` inside `location`; every other field in the filter " +
            "of the same name. Every filter takes one value or a list, " +
            "except `currentCompanyName`, one value only.",
            "A query shorter than the field's minimum answers 422, free.",
        ],
    },
    request: {
        method: "POST",
        path: "/v2/search/people/auto-completion-fields",
    },
    input: { schema: { body: zSearchPeopleAutocompleteBody } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
