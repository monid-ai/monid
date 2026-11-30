import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSlashyChatCompletionsBody } from "./schema/inputs.ts";

const chatUsageModel = {
    kind: UsageModelKind.COMPOSITE,
    components: {
        input_token: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.TOKEN,
            label: "Input tokens",
            description: "$1.00 per million uncached input (prompt) tokens",
            consumes: { credit: "default", amount: 0.000001 },
        },
        cached_input_token: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.TOKEN,
            label: "Cached input tokens",
            description: "$0.10 per million cached input (prompt) tokens",
            consumes: { credit: "default", amount: 0.0000001 },
        },
        output_token: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.TOKEN,
            label: "Output tokens",
            description: "$2.50 per million output (completion) tokens",
            consumes: { credit: "default", amount: 0.0000025 },
        },
    },
} as const;

export default defineEndpoint<
    typeof chatUsageModel,
    typeof zSlashyChatCompletionsBody
>({
    meta: {
        displayName: "Echo Chat Completions",
        summary:
            "Generate human-like writing with Echo, optionally matching a voice from reference URLs or texts.",
        description:
            "OpenAI-compatible chat completions powered by Slashy Labs' Echo " +
            "writing model. Built to draft plain, direct human prose (emails, " +
            "social posts, articles, replies) without robotic AI phrasing. " +
            "Pass up to 5 writing samples in `references` (public article, " +
            "LinkedIn, or X URLs, or pasted text) to match a specific voice " +
            "without copying content. 131,072-token context window and up to " +
            "4,096 output tokens.",
        docsUrl:
            "https://labs.slashy.com/docs/api-reference/create-a-chat-completion",
        categories: ["text-generation"],
        notes: [
            "The last message in `messages` must have role 'user' or 'system'.",
            "Messages must be text only; image or audio content parts return 400 unsupported_content.",
            "Tools/function calling, logprobs, audio output, and n > 1 are not supported.",
            "Streaming is not exposed; requests always run synchronously with stream=false and n=1.",
            "Reference URLs must be public pages (up to 20s fetch time, 600 words kept per reference). Private/login-gated pages return 422 reference_unreadable — paste the text instead.",
            "Pre-run estimates assume ~4 chars/token for messages, up to 800 tokens per reference, and max_completion_tokens ?? max_tokens ?? 4096 output tokens. Actual billing uses the response usage receipt ($1.00/1M uncached input, $0.10/1M cached input, $2.50/1M output).",
        ],
    },
    request: { method: "POST", path: "/v1/chat/completions" },
    input: {
        schema: {
            body: zSlashyChatCompletionsBody,
        },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                stream: false,
                n: 1,
            }),
        }),
    },
    usage: {
        model: chatUsageModel,
        estimate: ({ data }) => {
            const body = data.input.body;
            let inputTokens = 0;
            for (const msg of body.messages) {
                inputTokens += Math.ceil(msg.content.length / 4) + 4;
            }
            if (Array.isArray(body.references)) {
                for (const ref of body.references) {
                    if (typeof ref === "string") {
                        const isUrl = ref.startsWith("http://") ||
                            ref.startsWith("https://");
                        inputTokens += isUrl
                            ? 800
                            : Math.min(800, Math.ceil(ref.length / 4));
                    } else if ("url" in ref) {
                        inputTokens += 800;
                    } else {
                        inputTokens += Math.min(
                            800,
                            Math.ceil(ref.text.length / 4),
                        );
                    }
                }
            }
            const outputTokens = body.max_completion_tokens ??
                body.max_tokens ?? 4096;
            return {
                counts: {
                    input_token: inputTokens,
                    cached_input_token: 0,
                    output_token: outputTokens,
                },
            };
        },
        evidence: ({ data, utils }) => {
            const promptTokens = utils.json.num(
                data.output,
                "$.usage.prompt_tokens",
            );
            const cachedTokens = utils.json.optionalNum(
                data.output,
                "$.usage.prompt_tokens_details.cached_tokens",
            ) ?? 0;
            const uncachedPromptTokens = Math.max(
                0,
                promptTokens - cachedTokens,
            );
            const completionTokens = utils.json.num(
                data.output,
                "$.usage.completion_tokens",
            );
            return {
                counts: {
                    input_token: uncachedPromptTokens,
                    cached_input_token: cachedTokens,
                    output_token: completionTokens,
                },
            };
        },
    },
});
