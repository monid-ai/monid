import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import { zBingCopilotBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Ask Microsoft Copilot",
        summary:
            "Query the Microsoft Copilot consumer assistant with grounded web sources and optional coordinate geo-targeting.",
        description:
            "Run a prompt on the consumer Microsoft Copilot assistant from a " +
            "chosen country or latitude/longitude and return structured JSON " +
            "with the answer text, optional Markdown and cited web sources. " +
            "Use queryingai#answers/bing-ai-mode for Bing Search's Copilot " +
            "Search / AI Mode surface instead.",
        docsUrl: "https://docs.querying.ai/engines/bing-copilot",
        categories: ["ai-search", "geo"],
        notes: [
            "Billing: 1 base credit per completed answer. Optional add-ons: " +
            "+1 credit for location targeting, +0.25 credits for include.html, " +
            "+1 credit for include.resolvedPlaces.",
            "Failed tasks and non-2xx responses cost 0 credits.",
        ],
    },
    request: { method: "POST", path: "/answers/bing-copilot" },
    input: { schema: { body: zBingCopilotBody } },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_CALL,
                    label: "base answer",
                    description: "1 credit per completed Copilot answer",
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
                    ...(body.include?.resolvedPlaces === true
                        ? { resolved_places: 1 }
                        : {}),
                },
            };
        },
    },
});
