import { z } from "zod";

export const queryParams = z.object({
    min_sold_usd: z.number().int().min(0).optional(),
    min_offering_usd: z.number().int().min(0).optional(),
    since_days: z.number().int().min(1).max(180).optional(),
    state: z.string().max(4).optional(),
    has_verified_domain: z.boolean().optional(),
    min_distribution_gap: z.number().int().min(0).max(100).optional(),
    limit: z.number().int().min(1).max(100).optional(),
    offset: z.number().int().min(0).optional(),
}).strict();
