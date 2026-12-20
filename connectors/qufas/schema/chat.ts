import { defineEndpoint, preset, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { chatStart } from "./chat-start.ts";
import {
    bindModel,
    flashImage,
    imageSource,
    line,
    prompt,
    sourceUrl,
} from "./common.ts";

const text = z.union([
    z.strictObject({ role: z.enum(["system", "user"]), content: prompt }),
    z.strictObject({
        role: z.literal("assistant"),
        content: prompt,
        reasoning_content: z.string().optional(),
    }),
]);
const flashVisual = z.strictObject({
    role: z.literal("user"),
    content: z.array(z.union([
        z.strictObject({ type: z.literal("text"), text: prompt }),
        z.strictObject({
            type: z.literal("image_url"),
            image_url: z.strictObject({
                url: flashImage,
                detail: z.enum(["low", "high", "auto"]).optional(),
            }),
        }),
    ])).min(1),
});
const visual = z.strictObject({
    role: z.literal("user"),
    content: z.array(z.union([
        z.strictObject({ type: z.literal("text"), text: prompt }),
        z.strictObject({
            type: z.literal("image_url"),
            image_url: z.strictObject({ url: imageSource }),
        }),
        z.strictObject({
            type: z.literal("video_url"),
            video_url: z.strictObject({ url: sourceUrl }),
        }),
    ])).min(1),
});

const efforts = z.enum([
    "none",
    "minimal",
    "low",
    "medium",
    "high",
    "xhigh",
    "max",
]);
const flashThinking = z.union([
    z.boolean(),
    z.strictObject({
        type: z.enum(["enabled", "disabled"]),
        reasoning_effort: efforts.optional(),
    }),
    z.strictObject({ reasoning_effort: efforts }),
]).nullable();
const fnName = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);
const tool = z.strictObject({
    type: z.literal("function"),
    function: z.strictObject({
        name: fnName,
        description: z.string().optional(),
        parameters: z.looseObject({ type: z.literal("object") }),
    }),
});
const toolTurn = (flash: boolean) =>
    z.union([
        z.strictObject({
            role: z.literal("tool"),
            tool_call_id: prompt,
            name: fnName.optional(),
            content: z.string(),
        }),
        z.strictObject({
            role: z.literal("assistant"),
            content: flash
                ? z.string().nullable().optional()
                : z.string().nullable(),
            reasoning_content: z.string().optional(),
            tool_calls: z.array(z.strictObject({
                id: prompt,
                type: z.literal("function"),
                function: z.strictObject({
                    name: fnName,
                    arguments: z.string(),
                }),
            })).min(1),
        }),
    ]);

type ChatModel =
    | "qwen4-max"
    | "qwen3.8-flash"
    | "glm-5.3"
    | "deepseek-v4-pro"
    | "deepseek-v4.1-flash-1017"
    | "deepseek-v4.1-flash-1214";
type Rates = readonly [number, number, number];
function tokens([input, cached, output]: Rates) {
    return {
        input: line(Unit.TOKEN, input / 1e6, "Uncached prompt tokens"),
        cached: line(Unit.TOKEN, cached / 1e6, "Cached prompt tokens"),
        output: line(
            Unit.TOKEN,
            output / 1e6,
            "Completion tokens including reasoning",
        ),
    };
}

type ChatEstimate = (ctx: {
    data: {
        input: {
            body: {
                messages: unknown;
                tools?: unknown;
                max_tokens?: number;
                max_completion_tokens?: number;
                enable_thinking?: unknown;
                reasoning_effort?: unknown;
            };
        };
    };
}) => { counts: { input: number; output: number } };
const chatEstimate = preset(
    "qufas.chatEstimate",
    (model: string): ChatEstimate => ({ data }) => {
        const body = data.input.body;
        let input = 0;
        for (
            const ch of JSON.stringify({
                messages: body.messages,
                tools: body.tools,
            })
        ) {
            const n = ch.codePointAt(0)!;
            input += n <= 127 ? 1 : n <= 2047 ? 2 : n <= 65535 ? 3 : 4;
        }
        const qwen4 = model === "qwen4-max";
        const standard = body.enable_thinking === false ||
            body.reasoning_effort === "none";
        const output = body.max_tokens ?? body.max_completion_tokens ??
            (qwen4
                ? (standard ? 131072 : 262144)
                : model.startsWith("deepseek-v4.1-flash-")
                ? 384000
                : 8192);
        return { counts: { input, output } };
    },
);

// JSON Schema maxLength counts code points. Each non-BMP point costs
// one extra UTF-16 unit. For n such points, reject 257-n or more points.
// 129 non-BMP points alone always overflow. Use standard schema keywords
// so sealed units enforce the same limit before estimate and dispatch.
const cacheKey = prompt.max(256).meta({
    not: {
        anyOf: Array.from({ length: 129 }, (_, i) => ({
            minLength: 256 - i,
            pattern: "^(?:[\\u0000-\\uFFFF]*[^\\u0000-\\uFFFF]){" + (i + 1) +
                "}",
        })),
    },
});

export function chat(
    model: ChatModel,
    name: string,
    summary: string,
    max: number,
    rates: Rates,
    offPeak?: Rates,
) {
    const flash = model.startsWith("deepseek-v4.1-flash-");
    const vision = model === "qwen3.8-flash";
    const history = toolTurn(flash);
    const declaration = flash
        ? tool.extend({
            function: tool.shape.function.extend({
                parameters: tool.shape.function.shape.parameters.optional(),
            }),
        })
        : tool;
    const primary = z.strictObject({
        messages: z.array(
            vision
                ? z.union([text, visual, history])
                : model === "qwen4-max"
                ? text
                : flash
                ? z.union([text, flashVisual, history])
                : z.union([text, history]),
        ).min(1),
        max_tokens: z.int().min(1).max(max).optional(),
        ...(model === "deepseek-v4.1-flash-1214"
            ? {
                prompt_cache_key: cacheKey.optional(),
                x_session_id: z.string().regex(/^[\x21-\x7e]{1,256}$/)
                    .optional(),
            }
            : {}),
        enable_thinking: (model === "glm-5.3" ? z.literal(true) : z.boolean())
            .optional(),
        ...(model === "qwen4-max" ? {} : {
            tools: z.array(declaration).min(1).optional(),
            tool_choice: z.union([
                flash
                    ? z.enum(["auto", "none", "required"])
                    : z.enum(["auto", "none"]),
                z.strictObject({
                    type: z.literal("function"),
                    function: z.strictObject({ name: fnName }),
                }),
            ]).optional(),
            response_format: z.union([
                z.strictObject({ type: z.enum(["text", "json_object"]) }),
                ...(vision || flash
                    ? [z.strictObject({
                        type: z.literal("json_schema"),
                        json_schema: z.strictObject({
                            name: fnName,
                            schema: z.looseObject({
                                type: z.literal("object"),
                            }),
                            strict: z.boolean().optional(),
                        }),
                    })]
                    : []),
            ]).optional(),
        }),
        stream: z.boolean().optional(),
        top_p: z.number().gt(0).max(1).optional(),
        stop: z.union([prompt, z.array(prompt).min(1).max(4)]).optional(),
        ...(vision || model === "qwen4-max" || flash
            ? {
                seed: z.int().min(0).max(2147483647).optional(),
                presence_penalty: z.number().min(-2).max(2).optional(),
            }
            : {}),
        ...(vision || flash
            ? { parallel_tool_calls: z.boolean().optional() }
            : {}),
        ...(vision || model === "qwen4-max"
            ? {
                preserve_thinking: z.boolean().optional(),
                thinking_budget: z.int().min(1).max(max).optional(),
            }
            : {}),
        ...(model === "qwen4-max" || flash
            ? { reasoning_effort: efforts.optional() }
            : model === "deepseek-v4-pro"
            ? { reasoning_effort: z.enum(["high", "max"]).optional() }
            : {}),
        ...(flash
            ? {
                thinking: flashThinking.optional(),
                reasoning: z.strictObject({ effort: efforts }).optional(),
            }
            : {}),
        ...(model === "glm-5.3" ? { tool_stream: z.boolean().optional() } : {}),
        temperature:
            (flash ? z.number().min(0).max(2) : z.number().min(0).lt(2))
                .optional(),
    });
    const schema = !flash
        ? z.union([
            primary,
            primary.omit({ max_tokens: true }).extend({
                max_completion_tokens: primary.shape.max_tokens.unwrap(),
            }),
        ])
        : primary;
    // Limit both aliases only when standard mode is explicitly selected.
    const body = model === "qwen4-max"
        ? schema.meta({
            if: {
                anyOf: [
                    {
                        required: ["enable_thinking"],
                        properties: { enable_thinking: { const: false } },
                    },
                    {
                        required: ["reasoning_effort"],
                        properties: { reasoning_effort: { const: "none" } },
                    },
                ],
            },
            then: {
                properties: {
                    max_tokens: { maximum: 131072 },
                    max_completion_tokens: { maximum: 131072 },
                },
            },
        })
        : schema;
    const low = offPeak ? tokens(offPeak) : undefined;
    return defineEndpoint({
        meta: {
            displayName: name,
            summary,
            description: summary +
                " Send a conversation. Set a completion limit to control the reservation. Returns the assistant response, reasoning when supplied, and token usage as JSON.",
            categories: ["text-generation"],
            docsUrl: "https://qufas.ai/docs/api-reference/chat-completions",
            notes: [
                "Set stream to true for SSE. Local hosts can observe deltas with streamingTransport. Estimates count serialized input bytes and the completion cap.",
                ...(flash
                    ? ["Up to eight HTTPS or inline PNG, JPEG or WebP images and 10 MiB inline per request. Visual tokens can exceed the text estimate."]
                    : []),
                flash
                    ? "Omitting max_tokens can reserve 384000 output tokens. Temperature accepts 0 through 2 inclusive. Use reasoning_effort, thinking.reasoning_effort or reasoning.effort."
                    : "Use at most one of max_tokens and max_completion_tokens. Omission uses the service default and can reserve a large budget.",
                ...(model === "deepseek-v4.1-flash-1214"
                    ? [
                        "Optional routing hints. prompt_cache_key accepts nonblank text up to 256 UTF-16 units. x_session_id sets X-Session-ID on the chat POST only (1–256 visible ASCII characters without spaces). Reuse opaque values for related turns. Cache hits are not guaranteed.",
                    ]
                    : []),
                ...(model === "qwen4-max"
                    ? ["Standard mode allows 131072 tokens."]
                    : []),
                ...(vision
                    ? ["Image and video token usage depends on the media and can exceed the text estimate."]
                    : []),
                ...(low
                    ? ["Estimates reserve peak prices. A matched Qufas generation receipt supplies the actual USD debit. The default time band is only a cross-check."]
                    : []),
            ],
        },
        endpoint: "/v1/chat/" + model,
        request: { method: "POST", path: "/v1/chat/completions" },
        lifecycle: { start: chatStart },
        input: { schema: { body }, toRequest: bindModel(model, true) },
        output: {
            schema: z.looseObject({
                choices: z.array(
                    z.looseObject({
                        message: z.looseObject({
                            role: z.literal("assistant"),
                            content: z.string().nullable().optional(),
                            tool_calls: z.array(z.looseObject({})).optional(),
                        }),
                    }),
                ).min(1),
                usage: z.looseObject({
                    prompt_tokens: z.int().nonnegative(),
                    completion_tokens: z.int().nonnegative(),
                }),
            }),
        },
        usage: {
            model: {
                kind: UsageModelKind.COMPOSITE,
                components: {
                    ...tokens(rates),
                    ...(low
                        ? {
                            offpeak_input: low.input,
                            offpeak_cached: low.cached,
                            offpeak_output: low.output,
                        }
                        : {}),
                },
            },
            estimate: chatEstimate(model),
            evidence: ({ data, utils }) => {
                const read = (key: string) =>
                    utils.json.optionalNum(data.output, "$.usage." + key);
                const prompt = utils.json.num(
                    data.output,
                    "$.usage.prompt_tokens",
                );
                const output = utils.json.num(
                    data.output,
                    "$.usage.completion_tokens",
                );
                const hit = read("prompt_cache_hit_tokens"),
                    detail = read("prompt_tokens_details.cached_tokens"),
                    miss = read("prompt_cache_miss_tokens");
                const cacheRead = read("cache_read_tokens");
                const cached = hit ?? detail ?? cacheRead ??
                    (miss === undefined ? 0 : prompt - miss);
                const total = read("total_tokens");
                if (
                    ![prompt, output, cached].every((n) =>
                        Number.isSafeInteger(n) && n >= 0
                    ) || cached > prompt ||
                    detail !== undefined && cached !== detail ||
                    cacheRead !== undefined && cacheRead !== cached ||
                    miss !== undefined && miss + cached !== prompt ||
                    total !== undefined && total !== prompt + output ||
                    !(prompt + output)
                ) throw new Error("Inconsistent Qufas token receipt");
                const input = prompt - cached;
                if (
                    data.usage.model.kind === "COMPOSITE" &&
                    "offpeak_input" in data.usage.model.components
                ) {
                    // Unix epoch day zero was Thursday. Peak hours are weekdays 09–12 and 14–18 Beijing time.
                    const created = utils.json.optionalNum(
                        data.output,
                        "$.created",
                    );
                    if (created === undefined) {
                        return { counts: { input, cached, output } };
                    }
                    const t = created +
                        8 * 3600;
                    const day = (Math.floor(t / 86400) + 4) % 7,
                        hour = Math.floor(t / 3600) % 24;
                    if (
                        day === 0 || day === 6 || hour < 9 ||
                        hour >= 12 && hour < 14 || hour >= 18
                    ) {
                        return {
                            counts: {
                                offpeak_input: input,
                                offpeak_cached: cached,
                                offpeak_output: output,
                            },
                        };
                    }
                }
                return { counts: { input, cached, output } };
            },
        },
    });
}
