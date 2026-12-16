import { z } from "zod";

export const zCategoriesQuery = z.object({
    q: z.string().trim().min(2).max(100).describe(
        "Business category name or prefix to resolve.",
    ).optional(),
    page: z.number().int().min(1).optional(),
    page_size: z.number().int().min(1).max(100).optional(),
});
