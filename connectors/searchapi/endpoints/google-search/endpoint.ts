import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=google`: Google search. */
export default defineEndpoint({
    meta: {
        displayName: "Google Search Results",
        summary:
            "Search Google and return the organic results, answer box and AI " +
            "Overview.",
        description:
            "Live Google results for one query: organic results, ads, answer " +
            "box, knowledge graph, related questions, local pack and the AI " +
            "Overview when Google shows one. Set `location`, `gl` and `hl` to " +
            "see results as a searcher in that place would, and `page` for the " +
            "next ten. Google operators (site:, inurl:, quotes) work in `q`. " +
            "Use `searchapi#google/ai-mode` for Google's conversational AI " +
            "answer, and `searchapi#google/news` for news only.",
        docsUrl: "https://www.searchapi.io/docs/google",
        categories: ["web-search"],
        notes: [
            "Pass at least one of `q` or `kgmid`; a request with neither " +
            "is rejected before the wire.",
            "`latitude` and `longitude` go together, and cannot be " +
            "combined with `location` or `uule`.",
        ],
    },
    endpoint: "/google/search",
    request: { method: "GET", path: "/search" },
    input: {
        schema: {
            // the selector alternatives compile to anyOf (D4)
            queryParams: z.union([
                zQuery.required({ q: true }),
                zQuery.required({ kgmid: true }),
            ]),
        },
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: { ...data.input.queryParams, engine: "google" },
        }),
    },
});
