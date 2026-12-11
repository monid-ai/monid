import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";
import { zAegisStatsBody } from "./schema/inputs.ts";

/** `/events/stats` — event counts bucketed by time, category or country. */
export default defineEndpoint({
    meta: {
        displayName: "Risk Event Statistics",
        summary: "Count risk events by day, week, month, category or country.",
        description: "Count AEGIS risk events matching the same filters as " +
            "/events/search (countries, place, radius, dates, categories, " +
            "sources, minimum importance and sources), bucketed by day, " +
            "week, month, category or country. Returns the buckets with " +
            "key, label and count, the total, and the filters applied. " +
            "Suited for trend lines and for comparing places or periods " +
            "without paging through events.",
        docsUrl: "https://console.int-tech.solutions/docs",
        categories: ["risk-events"],
        notes: ["One request is billed per call."],
    },
    request: { method: "POST", path: "/events/stats" },
    input: { schema: { body: zAegisStatsBody, queryParams: zNoQuery } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "request",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
