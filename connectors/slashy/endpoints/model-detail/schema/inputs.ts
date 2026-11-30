import { z } from "zod";

export const zSlashyModelDetailPathParams = z.object({
    model: z.string().min(1).describe(
        "Model ID to retrieve (e.g. 'echo').",
    ),
}).strict();
