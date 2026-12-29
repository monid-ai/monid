import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { chatBody } from "./schema/inputs.ts";
export default defineEndpoint({
    meta: {
        displayName: "Huihui Qwen3.8 27B Abliterated FP8 (TrueOpen)",
        summary: "Generate a text reply from a conversation with Huihui 27B.",
        description:
            "Send system, user and assistant messages within a 128K context window. Read the non-streaming reply in choices[0].message.content. Estimates use UTF-8 bytes plus message overhead and the output limit. Final charges use reported tokens, with cached input priced at half the input rate.",
        docsUrl: "https://platform.trueopen.ai/guides",
        categories: ["text-generation"],
    },
    endpoint: "/v1/chat/huihui-27b",
    request: { method: "POST", path: "/v1/chat/completions" },
    input: {
        schema: {
            body: chatBody.extend({
                max_tokens: chatBody.shape.max_tokens.unwrap().default(1024),
            }),
        },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                model: "huihui-ai/huihui-qwen3.8-27b-abliterated",
                stream: false,
            }),
        }),
    },
    lifecycle: {
        start: async ({ utils }) => {
            const res = await utils.request();
            if (res.status >= 200 && res.status < 300) {
                const text = utils.json.optionalGet(
                    res.body,
                    "$.choices[0].message.content",
                );
                const input = utils.json.optionalGet(
                    res.body,
                    "$.usage.prompt_tokens",
                );
                const cached = utils.json.optionalGet(
                    res.body,
                    "$.usage.prompt_tokens_details.cached_tokens",
                ) ?? 0;
                const output = utils.json.optionalGet(
                    res.body,
                    "$.usage.completion_tokens",
                );
                if (
                    typeof text !== "string" || typeof input !== "number" ||
                    !Number.isSafeInteger(input) || input < 0 ||
                    typeof cached !== "number" ||
                    !Number.isSafeInteger(cached) || cached < 0 ||
                    cached > input || typeof output !== "number" ||
                    !Number.isSafeInteger(output) || output < 0
                ) {
                    return {
                        kind: "COMPLETED",
                        httpStatus: 502,
                        providerHttpStatus: res.status,
                        output: {
                            error: {
                                message:
                                    "Expected a TrueOpen chat reply with valid token usage.",
                            },
                        },
                    };
                }
            }
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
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
                    label: "Uncached input tokens",
                    consumes: { credit: "default", amount: 0.00000025 },
                },
                cached_token: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.TOKEN,
                    label: "Cached input tokens",
                    consumes: { credit: "default", amount: 0.000000125 },
                },
                output_token: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.TOKEN,
                    label: "Output tokens",
                    consumes: { credit: "default", amount: 0.000002 },
                },
            },
        },
        estimate: ({ data }) => {
            let bytes = 8;
            for (const m of data.input.body.messages) {
                bytes += 8;
                for (const ch of m.content) {
                    const cp = ch.codePointAt(0) ?? 0;
                    bytes += cp <= 127
                        ? 1
                        : cp <= 2047
                        ? 2
                        : cp <= 65535
                        ? 3
                        : 4;
                }
            }
            return {
                counts: {
                    input_token: bytes,
                    cached_token: 0,
                    output_token: data.input.body.max_tokens,
                },
            };
        },
        evidence: ({ data, utils }) => {
            const cached = utils.json.optionalNum(
                data.output,
                "$.usage.prompt_tokens_details.cached_tokens",
            ) ?? 0;
            return {
                counts: {
                    input_token:
                        utils.json.num(data.output, "$.usage.prompt_tokens") -
                        cached,
                    cached_token: cached,
                    output_token: utils.json.num(
                        data.output,
                        "$.usage.completion_tokens",
                    ),
                },
            };
        },
    },
});
