import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zLinkupSearchBody } from "./schema/inputs.ts";

/**
 * Linkup /search — real-time web search at four depths.
 *
 * SELECTED-PRICE billing: Linkup publishes one flat price per call for each
 * `depth` × `outputType` cell (flash/fast/standard share a row). The model
 * is a COMPOSITE with one line per published cell; estimate and evidence
 * read the request and count exactly one of them — the selection is a
 * COUNTING rule, never a model shape (design D19, the kling pattern). Both
 * fns read only the request, so they are byte-identical and intern to one
 * fnTable entry.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search",
        summary: "Search the live web for ranked pages, a sourced answer or " +
            "JSON in your own shape.",
        description: "Four depths trade speed for coverage: flash and fast " +
            "return in about a second, standard runs one agentic pass, deep " +
            "iterates for multi-hop questions. Each result carries name, " +
            "URL, page content and favicon. Supports inline citations, image " +
            "results, domain include and exclude lists, a date range, a " +
            "result count, a snippet length cap and rules that rank chosen " +
            "sites higher or lower. Suited for current events, fact checks, " +
            "grounding an agent's answer and collecting structured facts. To " +
            "read one result's full page, pass its url to linkup#fetch. For " +
            "a long, cross-checked report, use linkup#research.",
        docsUrl:
            "https://docs.linkup.so/pages/documentation/endpoints/search/reference",
        categories: ["web-search"],
        notes: [
            "$0.005 per search, or $0.006 with a sourced answer or " +
            "structured output. Depth 'deep' is $0.05, or $0.055 with an " +
            "answer or structured output. A search that finds nothing " +
            "returns an empty list and is still charged.",
        ],
    },
    request: { method: "POST", path: "/search" },
    input: {
        schema: {
            // Linkup requires depth and outputType; the binding defaults
            // them to the one-shot depth and raw sources, which are also the
            // two price selectors the estimate reads.
            body: zLinkupSearchBody.extend({
                depth: zLinkupSearchBody.shape.depth.default("fast"),
                outputType: zLinkupSearchBody.shape.outputType.default(
                    "searchResults",
                ),
            }),
        },
    },
    usage: {
        /** Linkup's published card, captured 2026-12-23
         *  (https://docs.linkup.so/pages/documentation/platform/pricing). */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                search: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    // $0.005 — flash/fast/standard, searchResults
                    consumes: { credit: "default", amount: 0.005 },
                    label: "search",
                    description: "flash, fast or standard depth, raw sources",
                },
                answer: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    // $0.006 — flash/fast/standard, sourcedAnswer/structured
                    consumes: { credit: "default", amount: 0.006 },
                    label: "search + answer",
                    description: "flash, fast or standard depth, sourced " +
                        "answer or structured output",
                },
                deep_search: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    // $0.05 — deep, searchResults
                    consumes: { credit: "default", amount: 0.05 },
                    label: "deep search",
                    description: "deep depth, raw sources",
                },
                deep_answer: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    // $0.055 — deep, sourcedAnswer/structured
                    consumes: { credit: "default", amount: 0.055 },
                    label: "deep search + answer",
                    description: "deep depth, sourced answer or structured " +
                        "output",
                },
            },
        },
        /** One call, priced by the request's `depth` × `outputType`. */
        estimate: ({ data }) => {
            const deep = data.input.body.depth === "deep";
            const raw = data.input.body.outputType === "searchResults";
            const key = deep
                ? (raw ? "deep_search" : "deep_answer")
                : (raw ? "search" : "answer");
            return { counts: { [key]: 1 } };
        },
        /** A 2xx is one billed call, an empty result list included: Linkup
         *  charges it (measured 2026-12-24). Linkup charges nothing on an
         *  error, and error envelopes never reach this fn. Keyed from the
         *  request. */
        evidence: ({ data }) => {
            const deep = data.input.body.depth === "deep";
            const raw = data.input.body.outputType === "searchResults";
            const key = deep
                ? (raw ? "deep_search" : "deep_answer")
                : (raw ? "search" : "answer");
            return { counts: { [key]: 1 } };
        },
    },
});
