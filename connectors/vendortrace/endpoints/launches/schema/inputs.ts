import { z } from "zod";

export const queryParams = z.object({
    source: z.enum(["yc", "show_hn", "github", "product_hunt"]).optional(),
    since_days: z.number().int().min(1).max(180).optional(),
    min_distribution_gap: z.number().int().min(0).max(100).optional(),
    has_paid_ads: z.boolean().optional(),
    has_marketing_automation: z.boolean().optional(),
    uses_ai: z.boolean().optional(),
    min_traction: z.number().int().min(0).optional(),
    limit: z.number().int().min(1).max(100).optional(),
    offset: z.number().int().min(0).optional(),
}).strict();
