import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";
import { zAegisEventPathParams } from "./schema/inputs.ts";

/** `/events/{event_id}` — one event with all its sources. */
export default defineEndpoint({
    meta: {
        displayName: "Get Risk Event",
        summary: "Get one risk event by id, with all of its sources.",
        description: "Fetch a single AEGIS risk event by the id " +
            "/events/search returned: UTC time, one-sentence English " +
            "description (and Turkish when available), category (main, " +
            "event, sub), countries, address, coordinates, importance, " +
            "actors and every source URL that reported it.",
        docsUrl: "https://console.int-tech.solutions/docs",
        categories: ["risk-events"],
        notes: ["An unknown id is a 404 and bills nothing."],
    },
    /** PUBLIC identity: the native path carries an `{event_id}`
     *  placeholder, which an endpoint identity cannot. */
    endpoint: "/events/get",
    request: { method: "GET", path: "/events/{event_id}" },
    input: {
        schema: { pathParams: zAegisEventPathParams, queryParams: zNoQuery },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "request",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
