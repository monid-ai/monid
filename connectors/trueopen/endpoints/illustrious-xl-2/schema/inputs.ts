import { z } from "zod";

const dimension = z.number().int().min(256).max(1024).multipleOf(64);
export const illustrationBody = z.strictObject({
    prompt: z.string().min(1).regex(/\S/).describe(
        "Describe the subject, style and framing. Danbooru tags are supported.",
    ),
    negative_prompt: z.string().describe(
        "Features to avoid in the illustration.",
    ).optional(),
    width: dimension.describe(
        "Width in pixels, in multiples of 64.",
    ).optional(),
    height: dimension.describe(
        "Height in pixels, in multiples of 64.",
    ).optional(),
    steps: z.number().int().min(1).max(28).describe(
        "Denoising steps per image.",
    ).optional(),
});
