import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { chatStart } from "./chat-start.ts";
import { bindModel, imageSource, line, mediaUrl, prompt } from "./common.ts";

const text = z.union([
    z.strictObject({ role: z.enum(["system", "user"]), content: prompt }),
    z.strictObject({
        role: z.literal("assistant"),
        content: prompt,
        reasoning_content: z.string().optional(),
    }),
]);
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
            video_url: z.strictObject({ url: mediaUrl }),
        }),
    ])).min(1),
});

const fnName = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);
const tool = z.strictObject({
    type: z.literal("function"),
    function: z.strictObject({
        name: fnName,
        description: z.string().optional(),
        parameters: z.looseObject({ type: z.literal("object") }),
    }),
});
const toolTurn = z.union([
    z.strictObject({
        role: z.literal("tool"),
        tool_call_id: prompt,
        content: z.string(),
    }),
    z.strictObject({
        role: z.literal("assistant"),
        content: z.string().nullable(),
        reasoning_content: z.string().optional(),
        tool_calls: z.array(z.strictObject({
            id: prompt,
            type: z.literal("function"),
            function: z.strictObject({ name: fnName, arguments: z.string() }),
        })).min(1),
    }),
]);

type ChatModel =
    | "qwen4-max"
    | "qwen3.8-flash"
    | "glm-5.3"
    | "deepseek-v4-pro"
    | "deepseek-v4.1-flash-1017";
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

export function chat(
    model: ChatModel,
    name: string,
    summary: string,
    max: number,
    rates: Rates,
    offPeak?: Rates,
) {
    const vision = model === "qwen3.8-flash";
    const body = z.strictObject({
        messages: z.array(
            vision
                ? z.union([text, visual, toolTurn])
                : model === "qwen4-max"
                ? text
                : z.union([text, toolTurn]),
        ).min(1),
        max_tokens: z.int().min(1).max(max),
        ...(model === "glm-5.3"
            ? {}
            : { enable_thinking: z.boolean().optional() }),
        ...(model === "qwen4-max" ? {} : {
            tools: z.array(tool).min(1).optional(),
            tool_choice: z.union([
                model.endsWith("1017")
                    ? z.enum(["auto", "none", "required"])
                    : z.enum(["auto", "none"]),
                z.strictObject({
                    type: z.literal("function"),
                    function: z.strictObject({ name: fnName }),
                }),
            ]).optional(),
            response_format: z.union([
                z.strictObject({ type: z.enum(["text", "json_object"]) }),
                ...(vision || model.endsWith("1017")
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
        ...(vision || model === "qwen4-max" || model.endsWith("1017")
            ? {
                seed: z.int().min(0).max(2147483647).optional(),
                presence_penalty: z.number().min(-2).max(2).optional(),
            }
            : {}),
        ...(vision || model.endsWith("1017")
            ? { parallel_tool_calls: z.boolean().optional() }
            : {}),
        ...(vision || model === "qwen4-max"
            ? {
                preserve_thinking: z.boolean().optional(),
                thinking_budget: z.int().min(1).max(max).optional(),
            }
            : {}),
        ...(model === "qwen4-max"
            ? {
                reasoning_effort: z.enum([
                    "none",
                    "minimal",
                    "low",
                    "medium",
                    "high",
                    "xhigh",
                    "max",
                ]).optional(),
            }
            : model === "deepseek-v4-pro"
            ? { reasoning_effort: z.enum(["high", "max"]).optional() }
            : model.endsWith("1017")
            ? {
                reasoning_effort: z.enum([
                    "none",
                    "low",
                    "medium",
                    "high",
                    "max",
                ]).optional(),
            }
            : {}),
        ...(model === "glm-5.3" ? { tool_stream: z.boolean().optional() } : {}),
        temperature: z.number().min(0).lt(2).optional(),
    });
    const low = offPeak ? tokens(offPeak) : undefined;
    return defineEndpoint({
        meta: {
            displayName: name,
            summary,
            description: summary +
                " Send a conversation and a completion token limit. Returns the assistant response, reasoning when supplied, and token usage as JSON.",
            categories: ["text-generation"],
            docsUrl: "https://qufas.ai/docs/api-reference/chat-completions",
            notes: [
                "Set stream to true for SSE. Local hosts can observe deltas with streamingTransport. Estimates count serialized input bytes and the completion cap.",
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
            estimate: ({ data }) => {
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
                return { counts: { input, output: body.max_tokens } };
            },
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
