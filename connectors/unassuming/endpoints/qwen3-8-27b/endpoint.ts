import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEmptyQuery, zQwenChatBody } from "../../schema/inputs.ts";

/**
 * POST https://unassuming.ai/v1/chat/completions — self-hosted Qwen/Qwen3.8-27B
 * running on owned AMD GPUs in Quebec, Canada via the custom HIP engine `r9k`
 * (127.9 tok/s, 2.64x vLLM, official unmodified FP8 weights, 256K context,
 * strict Zero Data Retention).
 *
 * Indicative wholesale starting rates: $0.03 / 1M input tokens,
 * $0.40 / 1M output tokens.
 */
export default defineEndpoint({
    meta: {
        displayName: "Unassuming AI Qwen3.8-27B (Self-Hosted ZDR)",
        summary:
            "Self-hosted Qwen/Qwen3.8-27B (FP8, 256K context) on Quebec AMD GPUs at 127.9 tok/s with Zero Data Retention.",
        description:
            "Run OpenAI-compatible chat completions against official " +
            "unmodified FP8 Qwen/Qwen3.8-27B hosted on owned AMD GPUs in " +
            "Quebec, Canada via the custom HIP engine r9k (127.9 tok/s, " +
            "2.64x vLLM under identical conditions). Supports a 256K " +
            "context window and strict Zero Data Retention: no prompts or " +
            "outputs are stored after processing or used for training.",
        docsUrl: "https://unassuming.ai/report",
        categories: ["llm-inference"],
        notes: [
            "Indicative wholesale starting rates: $0.03 / 1M input tokens and $0.40 / 1M output tokens.",
            "Hosted on owned bare-metal AMD GPUs in Quebec, Canada with custom HIP engine r9k (127.9 tok/s).",
            "Strict Zero Data Retention (ZDR): prompts and completions are never retained or used for training.",
            "Non-streaming synchronous completion (`stream: false`).",
        ],
    },
    endpoint: "/qwen3-8-27b",
    request: { method: "POST", path: "/v1/chat/completions" },
    input: {
        schema: {
            queryParams: zEmptyQuery,
            body: zQwenChatBody.extend({
                model: zQwenChatBody.shape.model.unwrap().default(
                    "Qwen/Qwen3.8-27B",
                ),
                max_tokens: zQwenChatBody.shape.max_tokens.unwrap().default(
                    1024,
                ),
            }),
        },
        toRequest: ({ data }) => {
            const raw = data.input.body;
            const body = typeof raw === "object" && raw !== null &&
                    !Array.isArray(raw)
                ? raw
                : {};
            return {
                body: {
                    ...body,
                    stream: false,
                },
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                input_token: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.TOKEN,
                    label: "Input tokens",
                    description: "$0.03 per million input tokens",
                    consumes: { credit: "default", amount: 0.00000003 },
                },
                output_token: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.TOKEN,
                    label: "Output tokens",
                    description: "$0.40 per million output tokens",
                    consumes: { credit: "default", amount: 0.0000004 },
                },
            },
        },
        estimate: ({ data }) => {
            let chars = 0;
            for (const msg of data.input.body.messages) {
                chars += msg.content.length;
            }
            return {
                counts: {
                    input_token: Math.max(1, Math.ceil(chars / 4)),
                    output_token: data.input.body.max_tokens,
                },
            };
        },
        evidence: ({ data, utils }) => {
            const pt = utils.json.optionalGet(
                data.output,
                "$.usage.prompt_tokens",
            );
            const ct = utils.json.optionalGet(
                data.output,
                "$.usage.completion_tokens",
            );
            return {
                counts: {
                    input_token: typeof pt === "number" && pt >= 0 ? pt : 0,
                    output_token: typeof ct === "number" && ct >= 0 ? ct : 0,
                },
            };
        },
    },
});
