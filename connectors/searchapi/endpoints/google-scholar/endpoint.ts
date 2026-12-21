import { z } from "zod";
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
        notes: [
            "Pass at least one of `q`, `cites` or `cluster`; a request with " +
            "none is rejected before the wire.",
            "`scisbd` 1 and 2 cannot be combined with `as_ylo` or `as_yhi`.",
        ],
    },
    endpoint: "/google/scholar",
    request: { method: "GET", path: "/search" },
    input: {
        schema: {
            // the selector alternatives compile to anyOf (D4)
            queryParams: z.union([
                zQuery.required({ q: true }),
                zQuery.required({ cites: true }),
                zQuery.required({ cluster: true }),
            ]),
        },
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: {
                ...data.input.queryParams,
                engine: "google_scholar",
            },
        }),
    },
});
