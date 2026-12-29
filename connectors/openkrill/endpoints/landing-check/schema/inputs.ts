import { z } from "zod";

export const zBody = z.object({
    url: z.string().min(3).max(2048),
}).strict();
