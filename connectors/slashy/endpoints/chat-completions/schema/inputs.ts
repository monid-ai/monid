import { z } from "zod";

const zChatMessage = z.object({
    role: z.enum(["system", "developer", "user", "assistant"]).describe(
        "Message role. The last message in messages must be 'user' or 'system'.",
    ),
    content: z.string().min(1).describe(
        "Plain text message content. Multimodal (image/audio) parts are not supported.",
    ),
}).strict();

const zUrlReference = z.object({
    url: z.string().min(1).describe(
        "Public URL to an article, blog post, LinkedIn post, or X/Twitter post for voice matching.",
    ),
    author: z.string().min(1).describe(
        "Optional author name for the writing sample. Use 'me' for your own writing.",
    ).optional(),
}).strict();

const zTextReference = z.object({
    text: z.string().min(1).describe(
        "Pasted writing sample text for voice matching (up to 600 words kept).",
    ),
    author: z.string().min(1).describe(
        "Optional author name for the writing sample. Use 'me' for your own writing.",
    ).optional(),
}).strict();

const zReference = z.union([
    z.string().min(1).describe(
        "A public URL (article, blog, LinkedIn, or X post) or raw writing sample text.",
    ),
    zUrlReference,
    zTextReference,
]);

const zResponseFormat = z.union([
    z.object({
        type: z.literal("text").describe("Plain text output."),
    }).strict(),
    z.object({
        type: z.literal("json_object").describe("Valid JSON object output."),
    }).strict(),
    z.object({
        type: z.literal("json_schema").describe(
            "Structured JSON conforming to json_schema.",
        ),
        json_schema: z.object({
            name: z.string().min(1).describe("Schema name."),
            description: z.string().describe("Optional schema description.")
                .optional(),
            schema: z.record(z.string(), z.unknown()).describe(
                "JSON Schema object describing the required response structure.",
            ).optional(),
            strict: z.boolean().describe(
                "Whether to enforce strict schema adherence.",
            ).optional(),
        }).strict(),
    }).strict(),
]);

export const zSlashyChatCompletionsBody = z.object({
    model: z.enum(["echo"]).describe(
        "Echo model ID. Defaults to 'echo'.",
    ).default("echo"),
    messages: z.array(zChatMessage).min(1).max(512).describe(
        "Conversation messages (1–512). The last message must come from 'user' or 'system'.",
    ),
    references: z.array(zReference).max(5).describe(
        "Up to 5 writing samples (public URLs or pasted text, up to 600 words kept each) for Echo to match in voice, not content.",
    ).optional(),
    max_tokens: z.number().int().min(1).max(4096).describe(
        "Maximum output tokens (1–4,096). Defaults to 4,096 or remaining context.",
    ).optional(),
    max_completion_tokens: z.number().int().min(1).max(4096).describe(
        "Maximum output tokens (1–4,096). Same as max_tokens; takes precedence if both are set.",
    ).optional(),
    temperature: z.number().min(0).max(2).describe(
        "Sampling temperature between 0 and 2 (vendor default: 1.0).",
    ).optional(),
    top_p: z.number().min(0).max(1).describe(
        "Nucleus sampling probability mass between 0 and 1.",
    ).optional(),
    min_p: z.number().min(0).max(1).describe(
        "Minimum token probability threshold between 0 and 1 (vendor default: 0.1).",
    ).optional(),
    presence_penalty: z.number().min(-2).max(2).describe(
        "Penalty for introducing new topics (-2 to 2).",
    ).optional(),
    frequency_penalty: z.number().min(-2).max(2).describe(
        "Penalty for repeating tokens (-2 to 2).",
    ).optional(),
    seed: z.number().int().describe(
        "Optional integer seed for best-effort deterministic sampling.",
    ).optional(),
    stop: z.union([
        z.string().min(1),
        z.array(z.string().min(1)).min(1).max(4),
    ]).describe("Up to 4 stop sequences where generation halts.").optional(),
    response_format: zResponseFormat.describe(
        "Optional output format constraint ('text', 'json_object', or 'json_schema').",
    ).optional(),
}).strict();
