import { z } from "zod";

export const zCategoriesQuery = z.object({
    q: z.string().trim().min(2).max(100).describe(
        "Business category name or prefix to resolve.",
    ),
});
