import { z } from "zod";

export const zLrsInput = z.strictObject({
    query: z.string().min(1).max(240),
    limit: z.number().int().min(1).max(40).default(10),
    country: z.string().regex(new RegExp("^[A-Za-z]{2}$")).nullable()
        .optional(),
    language: z.string().regex(new RegExp("^[A-Za-z]{2}$")).nullable()
        .optional(),
});
