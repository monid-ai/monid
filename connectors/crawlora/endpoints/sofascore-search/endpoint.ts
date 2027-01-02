import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSofascoreSearchQueryParams } from "./schema/inputs.ts";

/** GET /sofascore/search — 1 credit per 2xx (measured 2026-12-28). */
export default defineEndpoint({
    meta: {
        displayName: "Search teams and players (SofaScore)",
        summary:
            "Find sports teams, players and competitions by name on SofaScore, with id, sport and country.",
        docsUrl: "https://crawlora.net/docs/sofascore/sofascore-search",
        categories: ["sports"],
        notes: [
            "1 Crawlora credit per successful call. An empty result is billed.",
        ],
    },
    request: { method: "GET", path: "/sofascore/search" },
    input: { schema: { queryParams: zSofascoreSearchQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
