import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zGoogleMapsReviewsBody } from "./schema/inputs.ts";

/** `POST /v1/scrape` with the `google_maps/reviews` site tool. $0.001 per call that returns results; an empty list is free. */
export default defineEndpoint({
    endpoint: "/google-maps/reviews",
    meta: {
        displayName: "Stophy Google Maps Reviews",
        summary: "List one place's Google Maps reviews.",
        description:
            "List the reviews of one place, 20 at a time, with rating, text and date.",
        docsUrl: "https://docs.stophy.dev/site-tools",
        categories: ["maps"],
        notes: ["$0.001 per call that returns results; an empty list is free."],
    },
    request: { method: "POST", path: "/v1/scrape" },
    input: {
        schema: { body: zGoogleMapsReviewsBody },
        /** Every site tool shares `POST /v1/scrape`: the caller sends the
         *  tool's options, and its name is added here. */
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                tool: {
                    provider: "google_maps",
                    capability: "reviews",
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
