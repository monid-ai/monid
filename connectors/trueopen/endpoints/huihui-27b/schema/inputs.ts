import { z } from "zod";
export const chatBody = z.strictObject({
    messages: z.array(z.strictObject({
        role: z.enum(["system", "user", "assistant"]),
        content: z.string().min(1).regex(/\S/),
    })).min(1).describe("Text messages in chronological order."),
    max_tokens: z.number().int().min(1).max(32768).describe(
        "Output token limit within the shared 128K context window.",
    ).optional(),
    temperature: z.number().min(0).max(2).describe(
        "Sampling temperature. Lower values favor predictable replies.",
    ).optional(),
});
