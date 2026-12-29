import { z } from "zod";

export const zBody = z.object({
    year: z.number().int().min(1950).max(2100),
    make: z.string().min(1).max(60),
    model: z.string().min(1).max(80),
    limit: z.number().int().min(1).max(25).optional(),
}).strict();
