import { z } from "zod";

export const zBody = z.object({
    domain: z.string().min(3).max(253),
}).strict();
