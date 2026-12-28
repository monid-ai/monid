import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zVividseatsSearchQueryParams } from "./schema/inputs.ts";

/** GET /vividseats/search — 3 credits per 2xx (measured 2026-12-28). */
export default defineEndpoint({
    meta: {
        displayName: "Search events and ticket prices (Vivid Seats)",
        summary:
            "Find events, performers and venues on Vivid Seats, with dates, listing and ticket counts, and lowest, median and highest price.",
        docsUrl: "https://crawlora.net/docs/vivid-seats/vividseats-search",
        categories: ["events"],
        notes: [
            "3 Crawlora credits per successful call. An empty result is billed.",
            "Prices change often: recheck on the event page before quoting one.",
        ],
    },
    request: { method: "GET", path: "/vividseats/search" },
    input: { schema: { queryParams: zVividseatsSearchQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 3 },
        },
    },
});
