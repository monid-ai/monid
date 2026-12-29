import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import { zGoogleAiOverviewsBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Google AI Overviews",
        summary:
            "Capture Google Search's AI Overview block with cited sources, structured text blocks and geo/language targeting.",
        description:
            "Run a query (or a Google search URL) on Google Search and extract " +
            "the AI Overview answer as structured JSON, including text, " +
            "optional Markdown, cited source cards and links, with country, " +
            "US state, coordinate or UULE targeting and interface language " +
            "(hl). Use queryingai#serp/google/search instead when you also " +
            "need full organic results, ads and People Also Ask.",
        docsUrl: "https://docs.querying.ai/engines/google-ai-overviews",
        categories: ["ai-search", "geo"],
        notes: [
            "Billing: 1.25 base credits per completed task. Optional add-ons: " +
            "+1 credit for state or location targeting, +1 credit for " +
            "include.analysis, +1 credit for include.resolvedPlaces. UULE " +
            "and include.html do not add extra credits.",
            "Send either query or url (mutually exclusive). On this " +
            "synchronous route gotoMode defaults to live and accepts live or " +
            "none (deferred is refused with 422).",
        ],
    },
    request: { method: "POST", path: "/answers/google-ai-overviews" },
    input: { schema: { body: zGoogleAiOverviewsBody } },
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
                        "1.25 credits per completed Google AI Overview",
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
