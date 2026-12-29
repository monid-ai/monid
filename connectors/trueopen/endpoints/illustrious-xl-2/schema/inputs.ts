import { z } from "zod";

const dimension = z.number().int().min(256).max(1024).multipleOf(64);
export const illustrationBody = z.strictObject({
    prompt: z.string().min(1).regex(/\S/).describe(
        "Describe the subject, style and framing. Danbooru tags are supported.",
    ),
    negative_prompt: z.string().optional().describe(
        "Features to avoid in the illustration.",
    ),
    width: dimension.default(1024).describe(
        "Width in pixels, in multiples of 64.",
    ),
    height: dimension.default(1024).describe(
        "Height in pixels, in multiples of 64.",
    ),
    steps: z.number().int().min(1).max(28).default(20).describe(
        "Denoising steps per image.",
    ),
});
