import { z } from "zod";

export const zBody = z.object({
    country: z.string().min(2).max(60).describe(
        "The country the user works from, as a name or a 2-letter ISO code.",
    ),
    family: z.enum([
        "software",
        "data",
        "design",
        "product",
        "marketing",
        "sales",
        "support",
        "ops",
        "finance",
        "hr",
        "assistant",
        "other",
    ]).optional(),
    type: z.enum([
        "full_time",
        "part_time",
        "contract",
        "internship",
        "unspecified",
    ]).optional(),
    niche: z.enum([
        "crypto",
        "ai",
        "startup",
        "nonprofit",
        "academia",
        "government",
    ]).optional(),
    keywords: z.string().max(100).optional().describe(
        "Up to 5 words that must all appear in the job.",
    ),
    only_open: z.boolean().optional(),
    limit: z.number().int().min(1).max(25).optional(),
}).strict();
