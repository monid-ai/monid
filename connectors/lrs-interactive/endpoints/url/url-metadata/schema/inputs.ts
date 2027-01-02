import { z } from "zod";

export const zLrsInput = z.strictObject({
    url: z.string().min(1).max(2048),
});
