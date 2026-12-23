import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "LLM Pareto Router",
        summary:
            "Artificial Analysis × LMArena live LLM Pareto routing & FinOps savings — $0.40/call ($0 on errors).",
        description:
            "Use when choosing or routing LLM API providers to compute the live cost-quality-latency Pareto frontier. Requires workload (coding, reasoning, general_chat, high_throughput_extraction, agentic_tool_use). Joins Artificial Analysis pricing/TTFT/speed with LMArena Elo for primary/fallback models and monthly spend. $0.40/call ($0 on errors). Not for running LLM completions, prompt tuning, or GPU sizing.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/llm-model-cost-quality-router.json",
        categories: ["decision-models", "agents"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/llm-model-cost-quality-router",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.4 },
        },
    },
});
