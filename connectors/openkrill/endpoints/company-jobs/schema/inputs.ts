import { z } from "zod";

export const zBody = z.object({
    companies: z.array(z.string().min(1).max(300)).min(1).max(5),
    keyword: z.string().max(200).optional(),
    location: z.string().max(200).optional(),
    remote: z.boolean().optional(),
    department: z.string().max(200).optional(),
    postedSince: z.string().max(40).regex(/^\d{4}-\d{2}-\d{2}/).optional(),
    withSalary: z.boolean().optional(),
    limit: z.number().int().min(1).optional(),
}).strict();
