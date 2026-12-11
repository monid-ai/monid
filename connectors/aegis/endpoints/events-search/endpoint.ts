import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";
import { zAegisSearchBody } from "./schema/inputs.ts";

/** `/events/search` — meaning, literal-name and filter search over events. */
export default defineEndpoint({
    meta: {
        displayName: "Search Risk Events",
        summary:
            "Find risk events by meaning, exact names, place, date and category.",
        description: "Search AEGIS risk events (crime, conflict, natural " +
            "and environmental hazards, infrastructure and logistics " +
            "disruptions, protests and strikes). Combine a meaning query " +
            "('In Istanbul, port workers went on strike'), literal keywords " +
            "('NATO'), and filters: country codes, a place name, a radius " +
            "around a point, a date range, category slugs, source domains, " +
            "minimum importance and minimum number of sources. Returns per " +
            "event its id, UTC time, one-sentence English description, " +
            "category (main, event, sub), countries, address, coordinates, " +
            "importance, actors, source URLs and why it matched, plus " +
            "next_cursor for paging and the filters actually applied.",
        docsUrl: "https://console.int-tech.solutions/docs",
        categories: ["risk-events"],
        notes: [
            "One request is billed per call whatever the page size; an " +
            "empty result still bills.",
            "Get category slugs from /taxonomy before filtering by " +
            "category; an unknown slug is a 422 naming it.",
        ],
    },
    request: { method: "POST", path: "/events/search" },
    input: { schema: { body: zAegisSearchBody, queryParams: zNoQuery } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "request",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
