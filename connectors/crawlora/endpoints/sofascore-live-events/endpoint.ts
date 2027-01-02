import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSofascoreLiveEventsQueryParams } from "./schema/inputs.ts";

/** GET /sofascore/live-events — 1 credit per 2xx (measured 2026-12-28). */
export default defineEndpoint({
    meta: {
        displayName: "Live sports matches (SofaScore)",
        summary:
            "List a sport's matches in play from SofaScore: teams, current and period scores, status and tournament.",
        docsUrl: "https://crawlora.net/docs/sofascore/sofascore-live-events",
        categories: ["sports"],
        notes: [
            "1 Crawlora credit per successful call. An empty result is billed.",
            "data.fetched_at is the time the scores were read.",
        ],
    },
    request: { method: "GET", path: "/sofascore/live-events" },
    input: { schema: { queryParams: zSofascoreLiveEventsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
