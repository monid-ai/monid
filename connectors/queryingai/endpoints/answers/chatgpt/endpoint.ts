import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import { zChatgptBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Ask ChatGPT",
        summary:
            "Query the ChatGPT consumer web app with web search, citations, shopping cards, entities, places and optional multi-turn follow-ups.",
        description:
            "Run a prompt on the real ChatGPT consumer interface from a chosen " +
            "country, US state or latitude/longitude and get structured JSON: " +
            "answer text, cited and background sources, search fan-out queries, " +
            "shopping product cards, map places, entities and ads. Supports up " +
            "to 4 in-task follow-up turns, optional image inputs, HTML capture, " +
            "brand/competitor visibility analysis and Google Place ID resolution. " +
            "This queries the ChatGPT consumer app rather than the OpenAI model " +
            "API, so it reflects what real users see for GEO and AI search " +
            "monitoring.",
        docsUrl: "https://docs.querying.ai/engines/chatgpt",
        categories: ["ai-search", "geo"],
        notes: [
            "Billing: 1 credit per answer turn (1 + followUps.length). " +
            "Optional add-ons: +1 credit for state or location targeting, " +
            "+0.25 credits for include.html or include.rawHtml, +1 credit for " +
            "include.analysis, +1 credit for include.resolvedPlaces.",
            "Failed tasks and non-2xx responses cost 0 credits. Exact settled " +
            "credits come from credits.creditsCharged.",
            "Multi-turn conversations across separate tasks (continueFrom) " +
            "are intentionally omitted for shared-key tenant isolation; use " +
            "followUps for multi-turn runs within one isolated task.",
        ],
    },
    request: { method: "POST", path: "/answers/chatgpt" },
    input: { schema: { body: zChatgptBody } },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                answer: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "answer turn",
                    description:
                        "1 credit per turn (initial prompt + followUps)",
                    consumes: { credit: "default", amount: 1 },
                },
                place_targeting: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "place targeting",
                    description: "US state or latitude/longitude targeting",
                    consumes: { credit: "default", amount: 1 },
                },
                html_page: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "HTML page capture",
                    description: "include.html or include.rawHtml",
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
            const turns = 1 + (body.followUps?.length ?? 0);
            const hasPlace = body.state !== undefined ||
                body.location !== undefined;
            const hasHtml = body.include?.html === true ||
                body.include?.rawHtml === true;
            return {
                counts: {
                    answer: turns,
                    ...(hasPlace ? { place_targeting: 1 } : {}),
                    ...(hasHtml ? { html_page: 1 } : {}),
                    ...(body.include?.analysis === true ? { analysis: 1 } : {}),
                    ...(body.include?.resolvedPlaces === true
                        ? { resolved_places: 1 }
                        : {}),
                },
            };
        },
        evidence: ({ data }) => {
            const body = data.input.body;
            const turns = 1 + (body.followUps?.length ?? 0);
            const hasPlace = body.state !== undefined ||
                body.location !== undefined;
            const hasHtml = body.include?.html === true ||
                body.include?.rawHtml === true;
            return {
                counts: {
                    answer: turns,
                    ...(hasPlace ? { place_targeting: 1 } : {}),
                    ...(hasHtml ? { html_page: 1 } : {}),
                    ...(body.include?.analysis === true ? { analysis: 1 } : {}),
                    ...(body.include?.resolvedPlaces === true
                        ? { resolved_places: 1 }
                        : {}),
                },
            };
        },
    },
});
