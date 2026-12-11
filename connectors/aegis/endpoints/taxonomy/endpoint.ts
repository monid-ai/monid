import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** `/taxonomy` — the category tree. FREE. */
export default defineEndpoint({
    meta: {
        displayName: "Risk Event Categories",
        summary: "List the category tree (main, event, sub) and its slugs.",
        description: "The AEGIS category tree, three levels deep (main → " +
            "event → sub), with each node's slug, English and Turkish name. " +
            "The slugs are what the categories filter of /events/search and " +
            "/events/stats accepts. Free.",
        docsUrl: "https://console.int-tech.solutions/docs",
        categories: ["risk-events"],
    },
    request: { method: "GET", path: "/taxonomy" },
    input: { schema: { queryParams: zNoQuery } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
