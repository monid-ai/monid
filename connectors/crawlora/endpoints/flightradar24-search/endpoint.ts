import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zFlightradar24SearchQueryParams } from "./schema/inputs.ts";

/** GET /flightradar24/search — 1 credit per 2xx (measured 2026-12-28). */
export default defineEndpoint({
    meta: {
        displayName: "Look up flights and aircraft (Flightradar24)",
        summary:
            "Look up live flights, schedules, aircraft, airlines and airports on Flightradar24 by flight number, callsign, registration, code or name.",
        docsUrl: "https://crawlora.net/docs/flightradar24/flightradar24-find",
        categories: ["flights"],
        notes: [
            "1 Crawlora credit per successful call. An empty result is billed.",
        ],
    },
    request: { method: "GET", path: "/flightradar24/search" },
    input: { schema: { queryParams: zFlightradar24SearchQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
