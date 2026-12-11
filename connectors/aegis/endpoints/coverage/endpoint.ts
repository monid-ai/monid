import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** `/coverage` — which countries and dates can be queried. FREE. */
export default defineEndpoint({
    meta: {
        displayName: "Risk Event Coverage",
        summary: "Which countries and dates the event data covers.",
        description: "Countries with their event counts over the last 90 " +
            "days, the earliest event date, the date from which country " +
            "filters apply, and the longest look-back and date window " +
            "allowed. Call it before filtering by a country to know " +
            "whether coverage is dense or thin there. Free.",
        docsUrl: "https://console.int-tech.solutions/docs",
        categories: ["risk-events"],
    },
    request: { method: "GET", path: "/coverage" },
    input: { schema: { queryParams: zNoQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
