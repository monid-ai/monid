import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=google_scholar`: Google Scholar search. */
export default defineEndpoint({
    meta: {
        displayName: "Google Scholar Results",
        summary:
            "Search Google Scholar and return publications with authors, " +
            "citation count and links.",
        description:
            "Search Google Scholar and get publications with title, authors, " +
            "publication, year, snippet, citation count and PDF links. Filter " +
            "by year range with `as_ylo`/`as_yhi`.",
        docsUrl: "https://www.searchapi.io/docs/google-scholar",
        categories: ["academic-search"],
    },
    endpoint: "/google/scholar",
    request: { method: "GET", path: "/search" },
    input: {
        schema: { queryParams: zQuery },
        /** Pin the engine selector to `google_scholar`. */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: {
                ...data.input.queryParams,
                engine: "google_scholar",
            },
        }),
    },
});
