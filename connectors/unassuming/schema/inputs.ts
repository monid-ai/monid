import { z } from "zod";

/** OpenAI-compatible chat message object. */
export const zChatMessage = z.object({
    role: z.enum(["system", "user", "assistant", "tool"]),
    content: z.string().min(1),
    name: z.string().optional(),
});

/** Empty query parameters for OpenAI-compatible POST chat endpoints. */
export const zEmptyQuery = z.strictObject({});

/**
 * Request body mirror for self-hosted `POST /v1/chat/completions` on
 * `https://unassuming.ai/v1` (Qwen/Qwen3.8-27B FP8, 256K context).
 */
export const zQwenChatBody = z.object({
    model: z.literal("Qwen/Qwen3.8-27B").optional(),
    messages: z.array(zChatMessage).min(1),
    max_tokens: z.number().int().min(1).max(32_768).optional(),
    temperature: z.number().min(0).max(2).optional(),
    top_p: z.number().min(0).max(1).optional(),
    stop: z.union([z.string(), z.array(z.string()).max(4)]).optional(),
    seed: z.number().int().optional(),
});

/**
 * Request body mirror for multi-model `POST /v1/chat/completions` on
 * `https://api.unassuming.ai/v1`.
 */
export const zMultiModelChatBody = z.object({
    model: z.string().min(1),
    messages: z.array(zChatMessage).min(1),
    max_tokens: z.number().int().min(1).max(32_768).optional(),
    temperature: z.number().min(0).max(2).optional(),
    top_p: z.number().min(0).max(1).optional(),
    stop: z.union([z.string(), z.array(z.string()).max(4)]).optional(),
    seed: z.number().int().optional(),
});
