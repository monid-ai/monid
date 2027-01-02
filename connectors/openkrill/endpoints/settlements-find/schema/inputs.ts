import { z } from "zod";

export const zBody = z.object({
    where: z.string().max(80).optional(),
    bought_or_used: z.string().max(300).optional(),
    limit: z.number().int().min(1).max(50).optional(),
}).strict();
