import { z } from "zod";

export const zLrsInput = z.strictObject({
    cik: z.string().regex(new RegExp("^[0-9]{1,10}$")),
    limit: z.number().int().min(1).max(20).default(10),
});
