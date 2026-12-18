import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zChatBody } from "./schema/inputs.ts";

/**
 * The rate card IS the vendor meter. Anubis prices every model differently
 * (per token, per request, or free), and every non-streamed chat completion
 * on a prepaid key carries `usage.cost`, the exact USD debited. One
 * CREDIT here is one nano-dollar of that receipt, so the derived fold
 * (`counts × 1e-9`) and the consolidated claim agree to under 1e-9 USD.
 */
const chatUsageModel = {
    kind: UsageModelKind.PER_UNIT,
    unit: Unit.CREDIT,
    label: "Anubis cost (nano-USD)",
    description: "The call's reported cost: $0.000000001 per credit",
    consumes: { credit: "default", amount: 0.000000001 },
} as const;

// The caller states the output cap (D25): it bounds both the bill and the
// pre-run estimate.
const zBody = zChatBody.required({
    model: true,
    messages: true,
    max_tokens: true,
});

export default defineEndpoint<typeof chatUsageModel, typeof zBody>({
    meta: {
        displayName: "Anubis Chat Completion",
        summary: "Run a chat completion on any of 100+ LLMs through one " +
            "OpenAI-compatible call.",
        description: "Send an OpenAI-style chat (`model`, `messages`, " +
            "`max_tokens`) to any Anubis Router model: Claude, GPT, Gemini, " +
            "DeepSeek, Kimi, Qwen, GLM, Grok, MiniMax and more. Supports " +
            "system prompts, multi-turn history, image input on vision " +
            "models, tool calling and JSON / JSON-schema output. Returns " +
            "the standard `choices[].message` plus token `usage`. If the " +
            "model's primary supplier fails, Anubis retries another " +
            "supplier of the same model. Use it to delegate a sub-task to " +
            "a cheaper model, get a second opinion from a stronger one, or " +
            "compare answers across labs. Discover model ids (free) with " +
            "`anubis#v1/models`.",
        docsUrl: "https://anubisrouter.com/docs",
        categories: ["llm"],
        notes: [
            "Billed at the exact USD cost Anubis reports for the call " +
            "(`usage.cost`), which depends on the model: per token, per " +
            "request, or free. Errors bill zero.",
            "The estimate is a ceiling, not a quote: the larger of $0.12 " +
            "(the highest per-request price) and the UTF-8 bytes of " +
            "`messages`, `tools` and `response_format` at $3.50/M plus " +
            "`max_tokens` at $15/M (the highest token " +
            "rates, December 2026). Actual cost is usually far lower.",
            "Responses are never streamed; long reasoning generations can " +
            "take a few minutes.",
            "An unknown or disabled model id fails with a 4xx and bills " +
            "zero; check `anubis#v1/models` first.",
        ],
    },
    request: { method: "POST", path: "/v1/chat/completions" },
    input: {
        schema: { body: zBody },
        toRequest: ({ data, utils }) => {
            // toRequest uses raw Json typing; this fallback bridges the
            // validated body.
            const body = data.input.body ?? {};
            return {
                ...data.input,
                body: utils.json.merge(body, { stream: false }),
            };
        },
    },
    usage: {
        model: chatUsageModel,
        /** Ceiling hold in nano-USD: max($0.12 per request, prompt bytes at
         *  $3.50/M + max_tokens at $15/M). The prompt is everything billed
         *  as input: `messages`, plus `tools` and `response_format` when
         *  present (models bill tool and schema definitions as input
         *  tokens). One token per UTF-8 byte is the worst-case tokenizer. */
        estimate: ({ data }) => {
            const body = data.input.body;
            const prompt = JSON.stringify(body.messages) +
                (body.tools === undefined ? "" : JSON.stringify(body.tools)) +
                (body.response_format === undefined
                    ? ""
                    : JSON.stringify(body.response_format));
            let promptBytes = 0;
            for (const character of prompt) {
                const code = character.codePointAt(0) ?? 0;
                promptBytes += code <= 0x7f
                    ? 1
                    : code <= 0x7ff
                    ? 2
                    : code <= 0xffff
                    ? 3
                    : 4;
            }
            return {
                counts: {
                    CREDIT: Math.max(
                        120000000,
                        promptBytes * 3500 + body.max_tokens * 15000,
                    ),
                },
            };
        },
        /** The receipt in nano-dollars; the same field `consolidate`
         *  claims, so derived and claimed agree. */
        evidence: ({ data, utils }) => {
            const cost = utils.json.optionalNum(data.output, "$.usage.cost");
            return {
                counts: {
                    CREDIT: cost === undefined ? 0 : Math.round(cost * 1e9),
                },
            };
        },
    },
    lifecycle: {
        /** Relay one blocking JSON call, then require the cost receipt: a
         *  2xx without a numeric, non-negative `usage.cost` cannot be
         *  billed correctly (a key without a prepaid USD balance omits it),
         *  so it becomes a zero-billed 502 instead of a free success. */
        start: async ({ utils, logger }) => {
            const res = await utils.request();
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const cost = utils.json.optionalGet(res.body, "$.usage.cost");
            if (
                typeof cost !== "number" || !Number.isFinite(cost) || cost < 0
            ) {
                logger.warn("anubis returned no usage.cost receipt", {
                    status: res.status,
                });
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output: {
                        error: {
                            type: "missing_cost_receipt",
                            message: "Anubis returned no usage.cost receipt. " +
                                "The connector key must be a prepaid " +
                                "(credits) key billed in USD.",
                        },
                    },
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
});
