import { z } from "zod";

export const zLrsInput = z.strictObject({
    urls: z.array(z.string()).min(1).max(5),
});
