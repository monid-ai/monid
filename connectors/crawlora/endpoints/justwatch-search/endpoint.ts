import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zJustwatchSearchQueryParams } from "./schema/inputs.ts";

/** GET /justwatch/search — 3 credits per 2xx (measured 2026-12-28). */
export default defineEndpoint({
    meta: {
        displayName: "Where to watch a title (JustWatch)",
        summary:
            "Find films and shows by title on JustWatch, with the services that stream, rent or sell each one in a country.",
        docsUrl: "https://crawlora.net/docs/just-watch/justwatch-search",
        categories: ["entertainment"],
        notes: [
            "3 Crawlora credits per successful call. No match is a 404 and is not billed.",
        ],
    },
    request: { method: "GET", path: "/justwatch/search" },
    input: { schema: { queryParams: zJustwatchSearchQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 3 },
        },
    },
});
