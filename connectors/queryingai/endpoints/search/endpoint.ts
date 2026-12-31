import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../schema/lifecycle.ts";
import { zWebSearchBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Web Search",
        summary:
            "Agent-ready web search returning ranked URLs, titles, snippets and extracted page text with domain filtering and optional pro reranking.",
        description:
            "Search the live web and receive ranked results with clean page " +
            "text in one call, designed for AI agents and RAG pipelines. " +
            "Supports site:/-site:/after:/before: query operators, " +
            "includeDomains/excludeDomains, userLocation localization and " +
            "optional source pinning (bing, google or naver). Use " +
            "queryingai#scrape to fetch full Markdown or HTML from known URLs, " +
            "or queryingai#serp/google/search for raw Google SERP blocks.",
        docsUrl: "https://docs.querying.ai/engines/web-search",
        categories: ["web-search"],
        notes: [
            "Billing: 0.5 credits for standard search (default), 2 credits " +
            'for type: "pro" (multi-engine + LLM passage selection).',
            "Waits up to 30 s synchronously and polls GET /v1/async/task/{id} " +
            "automatically if still running. Failed searches cost 0 credits.",
        ],
    },
    request: { method: "POST", path: "/search" },
    input: { schema: { body: zWebSearchBody } },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_CALL,
                    label: "standard search",
                    description:
                        "0.5 credits per completed standard web search",
                    consumes: { credit: "default", amount: 0.5 },
                },
                pro_upgrade: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "pro search upgrade",
                    description:
                        'additional 1.5 credits when type is "pro" (total 2 credits)',
                    consumes: { credit: "default", amount: 1.5 },
                },
            },
        },
        estimate: ({ data }) => ({
            counts: {
                ...(data.input.body.type === "pro" ? { pro_upgrade: 1 } : {}),
            },
        }),
        evidence: ({ data }) => ({
            counts: {
                ...(data.input.body.type === "pro" ? { pro_upgrade: 1 } : {}),
            },
        }),
    },
});
