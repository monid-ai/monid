import { z } from "zod";

/**
 * `POST /v1/chat/completions` request body: the OpenAI chat-completions
 * shape Anubis Router accepts, mirrored for the fields an agent needs.
 * Optionality only (D25); the binding in `endpoint.ts` makes the
 * price-setting knobs required. `stream` is not mirrored: the connector
 * always sends `stream: false`, because the cost receipt rides on the
 * whole JSON response.
 */

const zTextPart = z.object({
    type: z.literal("text"),
    text: z.string(),
}).strict();

const zImagePart = z.object({
    type: z.literal("image_url"),
    image_url: z.object({
        url: z.string().describe(
            "Public https URL or a data: URI (base64) of the image.",
        ),
        detail: z.enum(["auto", "low", "high"]).optional(),
    }).strict(),
}).strict();

const zToolCall = z.object({
    id: z.string(),
    type: z.literal("function"),
    function: z.object({
        name: z.string(),
        arguments: z.string().describe("JSON-encoded arguments."),
    }).strict(),
}).strict();

export const zMessage = z.object({
    role: z.enum(["system", "developer", "user", "assistant", "tool"]),
    content: z.union([
        z.string(),
        z.array(z.union([zTextPart, zImagePart])),
        z.null(),
    ]).optional().describe(
        "Message text, or an array of text and image_url parts (image " +
            "input works only on vision models).",
    ),
    name: z.string().optional(),
    tool_calls: z.array(zToolCall).optional().describe(
        "Tool calls a previous assistant turn made.",
    ),
    tool_call_id: z.string().optional().describe(
        "On a `tool` message: the id of the call it answers.",
    ),
}).strict();

const zTool = z.object({
    type: z.literal("function"),
    function: z.object({
        name: z.string(),
        description: z.string().optional(),
        parameters: z.record(z.string(), z.unknown()).optional().describe(
            "JSON Schema of the function arguments.",
        ),
        strict: z.boolean().optional(),
    }).strict(),
}).strict();

export const zChatBody = z.object({
    model: z.string().min(1).optional().describe(
        "Anubis model id, e.g. `anthropic/claude-sonnet-5.5`, " +
            "`openai/gpt-6-sol`, `google/gemini-3.7-flash` or " +
            "`deepseek/deepseek-v4-pro`. List the ids this key can call " +
            "with `anubis#v1/models`.",
    ),
    messages: z.array(zMessage).min(1).optional().describe(
        "The conversation, oldest first.",
    ),
    max_tokens: z.number().int().min(1).optional().describe(
        "Maximum tokens to generate.",
    ),
    temperature: z.number().min(0).max(2).optional(),
    top_p: z.number().min(0).max(1).optional(),
    stop: z.union([z.string(), z.array(z.string()).max(4)]).optional(),
    seed: z.number().int().optional(),
    presence_penalty: z.number().min(-2).max(2).optional(),
    frequency_penalty: z.number().min(-2).max(2).optional(),
    reasoning_effort: z.enum(["low", "medium", "high"]).optional()
        .describe("Reasoning budget on reasoning models; ignored elsewhere."),
    response_format: z.union([
        z.object({ type: z.literal("text") }).strict(),
        z.object({ type: z.literal("json_object") }).strict(),
        z.object({
            type: z.literal("json_schema"),
            json_schema: z.record(z.string(), z.unknown()),
        }).strict(),
    ]).optional().describe(
        "Structured output: `json_object`, or `json_schema` with " +
            "`{name, schema, strict?}`.",
    ),
    tools: z.array(zTool).optional(),
    tool_choice: z.union([
        z.enum(["none", "auto", "required"]),
        z.object({
            type: z.literal("function"),
            function: z.object({ name: z.string() }).strict(),
        }).strict(),
    ]).optional(),
    parallel_tool_calls: z.boolean().optional(),
}).strict();
