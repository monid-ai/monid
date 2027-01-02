import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zAutocompleteCompanyBody } from "./schema/inputs.ts";

/** POST /api/enrichments/autocomplete_company — company-name typeahead
 *  over Skael's German commercial register mirror. */
export default defineEndpoint({
    meta: {
        displayName: "Autocomplete German Company Names",
        summary:
            "Typeahead over German commercial register company names, returning ids to look up.",
        description: "Resolve a partial company name to registered German " +
            "companies. Matches a prefix or substring of the name in " +
            "Skael's commercial register mirror and returns candidates " +
            "with canonical company id, legal name and form, register " +
            "court and number, status and city. The cheapest way to turn a " +
            "name a user typed into a company id; pass the id to " +
            "`skael#api/enrichments/get_company` for the profile. For " +
            "filters (place, legal form, status, purpose) use " +
            "`skael#api/enrichments/search_company`.",
        docsUrl:
            "https://api.skael.de/docs/enrichments/registries/handelsregister/autocomplete-company",
        categories: ["company-enrichment"],
        notes: [
            "1 Skael credit when at least one company matches; no match " +
            "is free.",
        ],
    },
    request: { method: "POST", path: "/api/enrichments/autocomplete_company" },
    input: { schema: { body: zAutocompleteCompanyBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "typeahead",
            description:
                "what the typeahead drew, as Skael's receipt totals it",
        },
        /** x-credits: 1 when at least one company matches, else 0. */
        estimate: () => ({ counts: { CREDIT: 1 } }),
    },
});
