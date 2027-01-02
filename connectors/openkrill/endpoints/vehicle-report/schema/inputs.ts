import { z } from "zod";

export const zBody = z.object({
    year: z.number().int().min(1950).max(2100).optional(),
    make: z.string().min(1).max(60).optional(),
    model: z.string().min(1).max(80).optional(),
    vin: z.string().regex(/^[A-HJ-NPR-Za-hj-npr-z0-9]{17}$/).optional(),
}).strict();
