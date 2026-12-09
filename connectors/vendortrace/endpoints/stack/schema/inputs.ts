import { z } from "zod";

export const queryParams = z.object({
    domain: z.string(),
    include_subprocessors: z.boolean().optional(),
    refresh: z.boolean().optional(),
}).strict();
