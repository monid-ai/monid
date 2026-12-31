import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import { zMetaAiBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Ask Meta AI",
        summary:
            "Query the Meta AI consumer web assistant with grounded web sources and country targeting.",
        description:
            "Run a prompt on the Meta AI consumer web assistant from a chosen " +
            "country and return structured JSON with the answer text, optional " +
            "Markdown and cited web sources. Useful for tracking brand " +
            "mentions and citations on Meta AI alongside ChatGPT, Perplexity " +
            "and Gemini.",
        docsUrl: "https://docs.querying.ai/engines/meta-ai",
        categories: ["ai-search", "geo"],
        notes: [
            "Billing: 1 base credit per completed answer. Optional add-ons: " +
            "+0.25 credits for include.html, +1 credit for " +
            "include.resolvedPlaces.",
            "Failed tasks and non-2xx responses cost 0 credits.",
        ],
    },
    request: { method: "POST", path: "/answers/meta-ai" },
    input: { schema: { body: zMetaAiBody } },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_CALL,
                    label: "base answer",
                    description: "1 credit per completed Meta AI answer",
                    consumes: { credit: "default", amount: 1 },
                },
                html_page: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "HTML page capture",
                    description: "include.html",
                    consumes: { credit: "default", amount: 0.25 },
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
                    ...(body.include?.html === true ? { html_page: 1 } : {}),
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
                    ...(body.include?.html === true ? { html_page: 1 } : {}),
                    ...(body.include?.resolvedPlaces === true
                        ? { resolved_places: 1 }
                        : {}),
                },
            };
        },
    },
});
