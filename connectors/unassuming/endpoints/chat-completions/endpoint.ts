import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEmptyQuery, zMultiModelChatBody } from "../../schema/inputs.ts";

/**
 * POST https://api.unassuming.ai/v1/chat/completions — OpenAI-compatible
 * multi-model LLM gateway serving high-demand open-weight models
 * (DeepSeek-V4.1-Flash, DeepSeek-V4-Pro, Kimi-K3.2-Flash, Kimi-K3.1-Pro,
 * GLM-5.4, MiniMax-M4) at 70-85% below published list prices with strict
 * Zero Data Retention (ZDR) and a 99.9%+ availability target.
 *
 * Enterprise Claude, GPT, and Gemini access is also available subject to
 * provider approval and regional availability.
 */
export default defineEndpoint({
    meta: {
        displayName: "Unassuming AI Multi-Model Chat Completions",
        summary:
            "OpenAI-compatible multi-model LLM gateway (DeepSeek, Kimi, GLM, MiniMax) at 70-85% below list prices with ZDR.",
        description:
            "Send OpenAI-compatible chat completion requests to Unassuming " +
            "AI's multi-model gateway (`https://api.unassuming.ai/v1`). " +
            "Covers select DeepSeek (deepseek-v4.1-flash, " +
            "deepseek-v4.1-flash-1214, deepseek-v4-pro), Kimi " +
            "(kimi-k3.2-flash, kimi-k3.1-pro), GLM (glm-5.4), and MiniMax " +
            "(minimax-m4) models at 70-85% below published list prices, " +
            "backed by hourly live TTFT and speed tests and a 99.9%+ " +
            "availability target. Enterprise Claude, GPT, and Gemini " +
            "access is available subject to provider approval and regional " +
            "availability. Strict Zero Data Retention (ZDR).",
        docsUrl: "https://api.unassuming.ai",
        categories: ["llm-inference"],
        notes: [
            "Select GLM, DeepSeek, and Kimi models are priced 70-85% below published list prices.",
            "Indicative base rates modeled here: $0.05 / 1M input tokens and $0.20 / 1M output tokens (model-specific wholesale rates available).",
            "Enterprise Claude, GPT, and Gemini access is subject to provider approval and regional availability.",
            "Strict Zero Data Retention (ZDR) and 99.9%+ availability target.",
        ],
    },
    endpoint: "/chat-completions",
    request: {
        method: "POST",
        baseUrl: "https://api.unassuming.ai",
        path: "/v1/chat/completions",
    },
    input: {
        schema: {
            queryParams: zEmptyQuery,
            body: zMultiModelChatBody.extend({
                max_tokens: zMultiModelChatBody.shape.max_tokens.unwrap()
                    .default(1024),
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
                    description: "$0.05 per million input tokens",
                    consumes: { credit: "default", amount: 0.00000005 },
                },
                output_token: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.TOKEN,
                    label: "Output tokens",
                    description: "$0.20 per million output tokens",
                    consumes: { credit: "default", amount: 0.0000002 },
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
