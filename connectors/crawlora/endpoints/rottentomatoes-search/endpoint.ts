import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRottentomatoesSearchQueryParams } from "./schema/inputs.ts";

/** GET /rottentomatoes/search — 2 credits per 2xx (measured 2026-12-28). */
export default defineEndpoint({
    meta: {
        displayName: "Search film and TV scores (Rotten Tomatoes)",
        summary:
            "Find films and shows by title on Rotten Tomatoes, with Tomatometer score, certified-fresh flag, year and cast.",
        docsUrl:
            "https://crawlora.net/docs/rotten-tomatoes/rottentomatoes-search",
        categories: ["entertainment"],
        notes: [
            "2 Crawlora credits per successful call. An empty result is billed.",
        ],
    },
    request: { method: "GET", path: "/rottentomatoes/search" },
    input: { schema: { queryParams: zRottentomatoesSearchQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 2 },
        },
    },
});
