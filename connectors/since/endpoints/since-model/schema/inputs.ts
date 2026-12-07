import { z } from "zod";

/** `GET /v1/since/{model}` path params. */
export const zSinceModelPathParams = z.object({
    model: z.string().min(1).max(200).describe(
        "The model's id as it is called on its maker's API. Example: " +
            "claude-sonnet-5-5, gpt-5.",
    ),
}).strict();
