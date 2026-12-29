import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zGoogleMapsSearchBody } from "./schema/inputs.ts";

/** `POST /v1/scrape` with the `google_maps/search` site tool. $0.001 per call that returns results; an empty list is free. */
export default defineEndpoint({
    endpoint: "/google-maps/search",
    meta: {
        displayName: "Stophy Google Maps Search",
        summary: "Find places on Google Maps.",
        description:
            "Find places by what they are and where, with address, phone, rating, hours and `place_id`. For a place's reviews, use `stophy#google-maps/reviews`.",
        docsUrl: "https://docs.stophy.dev/site-tools",
        categories: ["maps"],
        notes: ["$0.001 per call that returns results; an empty list is free."],
    },
    request: { method: "POST", path: "/v1/scrape" },
    input: {
        schema: { body: zGoogleMapsSearchBody },
        /** Every site tool shares `POST /v1/scrape`: the caller sends the
         *  tool's options, and its name is added here. */
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                tool: {
                    provider: "google_maps",
                    capability: "search",
                    options: data.input.body ?? {},
                },
            },
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "calls with results",
            description: "one call that returned at least one result",
            consumes: { credit: "default", amount: 0.001 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** An empty list is free. */
        evidence: ({ data, utils }) => {
            const found = utils.json.optionalGet(data.output, "$.data.items");
            return {
                counts: {
                    RESULT: Array.isArray(found) && found.length > 0 ? 1 : 0,
                },
            };
        },
    },
});
