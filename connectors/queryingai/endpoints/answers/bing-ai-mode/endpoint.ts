import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import { zBingAiModeBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Bing AI Mode",
        summary:
            "Query Bing's Copilot Search (AI Mode) results page with structured answer text, inline citations and sources.",
        description:
            "Run a search query on Bing's Copilot Search / AI Mode surface in " +
            "a chosen country or US state and get structured JSON with the AI " +
            "answer, optional Markdown, inline citation links and cited web " +
            "sources. Use queryingai#answers/bing-copilot for the standalone " +
            "Microsoft Copilot chat assistant instead.",
        docsUrl: "https://docs.querying.ai/engines/bing-ai-mode",
        categories: ["ai-search", "geo"],
        notes: [
            "Billing: 1.25 base credits per completed task. Optional add-ons: " +
            "+1 credit for US state targeting, +1 credit for " +
            "include.resolvedPlaces. include.html is free on Bing AI Mode.",
            "Failed tasks and non-2xx responses cost 0 credits.",
        ],
    },
    request: { method: "POST", path: "/answers/bing-ai-mode" },
    input: { schema: { body: zBingAiModeBody } },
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
                        "1.25 credits per completed Bing AI Mode answer",
                    consumes: { credit: "default", amount: 1.25 },
                },
                place_targeting: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "state targeting",
                    description: "US state geo-targeting (state)",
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
                    ...(body.state !== undefined ? { place_targeting: 1 } : {}),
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
                    ...(body.state !== undefined ? { place_targeting: 1 } : {}),
                    ...(body.include?.resolvedPlaces === true
                        ? { resolved_places: 1 }
                        : {}),
                },
            };
        },
    },
});
