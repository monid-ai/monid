import { z } from "zod";

export const zBrandQueryParams = z.object({
    domain: z.string().min(1).describe(
        "The company's domain, such as stripe.com. A URL works too.",
    ),
}).strict();
