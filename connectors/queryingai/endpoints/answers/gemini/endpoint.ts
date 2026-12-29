import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import { zGeminiBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Ask Gemini",
        summary:
            "Query the Google Gemini consumer web app with grounded sources, search queries, places and optional US state or coordinate targeting.",
        description:
            "Run a prompt on the consumer Gemini web interface from a chosen " +
            "country, US state or latitude/longitude and receive structured " +
            "JSON with the answer text, cited web sources, generated search " +
            "queries and optional HTML capture, brand/competitor analysis and " +
            "resolved Google Place IDs. Reflects what real users see in the " +
            "Gemini consumer app rather than the Gemini developer API.",
        docsUrl: "https://docs.querying.ai/engines/gemini",
        categories: ["ai-search", "geo"],
        notes: [
            "Billing: 1.25 base credits per completed answer. include.html is " +
            "included at no extra cost on Gemini. Optional add-ons: +1 credit " +
            "for state or location targeting, +1 credit for include.analysis, " +
            "+1 credit for include.resolvedPlaces.",
            "Failed tasks and non-2xx responses cost 0 credits.",
        ],
    },
    request: { method: "POST", path: "/answers/gemini" },
    input: { schema: { body: zGeminiBody } },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_CALL,
                    label: "base answer",
                    description: "1.25 credits per completed Gemini answer",
                    consumes: { credit: "default", amount: 1.25 },
                },
                place_targeting: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "place targeting",
                    description: "US state or latitude/longitude targeting",
                    consumes: { credit: "default", amount: 1 },
                },
                analysis: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "brand analysis",
                    description: "include.analysis",
                    consumes: { credit: "default", amount: 1 },
                },
                resolved_places: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "resolved places",
                    description: "include.resolvedPlaces",
                    consumes: { credit: "default", amount: 1 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            const hasPlace = body.state !== undefined ||
                body.location !== undefined;
            return {
                counts: {
                    ...(hasPlace ? { place_targeting: 1 } : {}),
                    ...(body.include?.analysis === true ? { analysis: 1 } : {}),
                    ...(body.include?.resolvedPlaces === true
                        ? { resolved_places: 1 }
                        : {}),
                },
            };
        },
        evidence: ({ data }) => {
            const body = data.input.body;
            const hasPlace = body.state !== undefined ||
                body.location !== undefined;
            return {
                counts: {
                    ...(hasPlace ? { place_targeting: 1 } : {}),
                    ...(body.include?.analysis === true ? { analysis: 1 } : {}),
                    ...(body.include?.resolvedPlaces === true
                        ? { resolved_places: 1 }
                        : {}),
                },
            };
        },
    },
});
