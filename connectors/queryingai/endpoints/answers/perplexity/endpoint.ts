import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import { zPerplexityBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Ask Perplexity",
        summary:
            "Query the Perplexity consumer answer engine with inline web citations, sources, related questions and optional geo-targeting.",
        description:
            "Run a prompt on the Perplexity consumer web interface from a " +
            "chosen country or latitude/longitude and return structured JSON: " +
            "the answer text (and optional Markdown with inline citation links), " +
            "cited sources, generated search queries and related follow-ups. " +
            "Use it for AI search monitoring, citation tracking and GEO.",
        docsUrl: "https://docs.querying.ai/engines/perplexity",
        categories: ["ai-search", "geo"],
        notes: [
            "Billing: 1 base credit per completed answer. Optional add-ons: " +
            "+1 credit for location targeting, +0.25 credits for include.html, " +
            "+1 credit for include.analysis, +1 credit for " +
            "include.resolvedPlaces.",
            "Perplexity supports country and latitude/longitude location " +
            "targeting (not US state codes). Failed tasks cost 0 credits.",
        ],
    },
    request: { method: "POST", path: "/answers/perplexity" },
    input: { schema: { body: zPerplexityBody } },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_CALL,
                    label: "base answer",
                    description: "1 credit per completed Perplexity answer",
                    consumes: { credit: "default", amount: 1 },
                },
                place_targeting: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "place targeting",
                    description: "latitude/longitude geo-targeting",
                    consumes: { credit: "default", amount: 1 },
                },
                html_page: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "HTML page capture",
                    description: "include.html",
                    consumes: { credit: "default", amount: 0.25 },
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
            return {
                counts: {
                    ...(body.location !== undefined
                        ? { place_targeting: 1 }
                        : {}),
                    ...(body.include?.html === true ? { html_page: 1 } : {}),
                    ...(body.include?.analysis === true ? { analysis: 1 } : {}),
                    ...(body.include?.resolvedPlaces === true
                        ? { resolved_places: 1 }
                        : {}),
                },
            };
        },
        evidence: ({ data }) => {
            const body = data.input.body;
            return {
                counts: {
                    ...(body.location !== undefined
                        ? { place_targeting: 1 }
                        : {}),
                    ...(body.include?.html === true ? { html_page: 1 } : {}),
                    ...(body.include?.analysis === true ? { analysis: 1 } : {}),
                    ...(body.include?.resolvedPlaces === true
                        ? { resolved_places: 1 }
                        : {}),
                },
            };
        },
    },
});
