import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSearchCompanyBody } from "./schema/inputs.ts";

/** POST /api/enrichments/search_company — filtered search over Skael's
 *  German commercial register mirror. */
export default defineEndpoint({
    meta: {
        displayName: "Search German Companies",
        summary:
            "Search the German commercial register by name, place, court, legal form, status, purpose, role, capital or WZ code.",
        description: "Search Skael's mirror of the German commercial " +
            "register (Handelsregister) and get one page of matching " +
            "companies: canonical company id, legal name and form, " +
            "register court and number, register and life status, " +
            "insolvency stage and city. Combine free text (every word must " +
            "appear in name, former names, register number, office, " +
            "address, purpose or people) with strict filters: legal form, " +
            "city, court, postal code, active / insolvent / deleted, " +
            "insolvency stage, business purpose, a role a person holds " +
            "(e.g. PROKURIST), registered capital range and WZ 2008 " +
            "industry code. Page with `page` or `next_cursor`, up to 100 " +
            "per page and 10,000 matches in total. Use it to build lists " +
            "of German companies or to find the id of one; reach for " +
            "`skael#api/enrichments/autocomplete_company` for a cheaper " +
            "name-only typeahead and " +
            "`skael#api/enrichments/get_company` for the full profile of " +
            "one result.",
        docsUrl:
            "https://api.skael.de/docs/enrichments/registries/handelsregister/search-company",
        categories: ["company-enrichment"],
        notes: [
            "10 Skael credits when the requested page returns at least one " +
            "company; a page without companies (also one past the last) " +
            "is free.",
            "`query` is required when no selective filter is set, and then " +
            "needs at least three searchable characters. `page` and " +
            "`cursor` are mutually exclusive, as are `filters.status` and " +
            "`filters.register_status`.",
            "When the mirror finds nothing or is unavailable, Skael falls " +
            "back to a live query of the official register portal using " +
            "only the query, court and legal form; `_registry_meta.source` " +
            "says which answered (`skael_register` or `handelsregister`).",
        ],
    },
    request: { method: "POST", path: "/api/enrichments/search_company" },
    input: { schema: { body: zSearchCompanyBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "search page",
            description: "what the search drew, as Skael's receipt totals it",
        },
        /** x-credits: 10 per page with at least one company, else 0. */
        estimate: () => ({ counts: { CREDIT: 10 } }),
    },
});
