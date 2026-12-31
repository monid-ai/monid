import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import { zGoogleAiModeBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Google AI Mode",
        summary:
            "Query Google's conversational AI Mode surface and get structured answers, cited sources, shopping cards, places and ads.",
        description:
            "Run a query (or Google search URL) on Google AI Mode from a " +
            "chosen country, US state, coordinate or UULE location and return " +
            "structured JSON: answer text, optional Markdown, cited sources, " +
            "shopping products, map places and ads. Supports brand/competitor " +
            "visibility analysis and Google Place ID resolution. Use " +
            "queryingai#answers/google-ai-overviews for standard Search AI " +
            "Overviews instead.",
        docsUrl: "https://docs.querying.ai/engines/google-ai-mode",
        categories: ["ai-search", "geo"],
        notes: [
            "Billing: 1.25 base credits per completed task. Optional add-ons: " +
            "+1 credit for state or location targeting, +1 credit for " +
            "include.analysis, +1 credit for include.resolvedPlaces. UULE " +
            "and include.html are free.",
            "Send either query or url (mutually exclusive). On this " +
            "synchronous route gotoMode defaults to live and accepts live or " +
            "none.",
        ],
    },
    request: { method: "POST", path: "/answers/google-ai-mode" },
    input: { schema: { body: zGoogleAiModeBody } },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_CALL,
                    label: "base answer",
                    description:
                        "1.25 credits per completed Google AI Mode answer",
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
