import { defineEndpoint } from "@shared/core";
import { zSearchLightAutocompleteQueryParams } from "./schema/inputs.ts";

/** GET /search-light/autocomplete — Google Autocomplete. */
export default defineEndpoint({
    meta: {
        displayName: "Google Autocomplete",
        summary: "Get Google's search suggestions for a partial query.",
        description:
            "Return the suggestions Google shows in the search box while someone types a partial query, in the chosen interface language. Suited to keyword research, content ideas, long-tail discovery and checking what people really ask about a topic. Cheap and fast: one credit for the whole suggestion list. To search for a suggestion use scrappa#search.",
        docsUrl:
            "https://scrappa.co/docs/google-search-api/google_search_autocomplete",
        categories: ["web-search", "seo"],
        notes: [
            "`limit` caps the suggestions returned. `hl` sets the language of the suggestions.",
        ],
    },
    request: { method: "GET", path: "/search-light/autocomplete" },
    input: {
        schema: {
            queryParams: zSearchLightAutocompleteQueryParams,
        },
    },
});
