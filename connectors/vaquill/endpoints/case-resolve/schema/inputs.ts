import { z } from "zod";

export const zInput = z.strictObject({
    citations: z.array(z.string().min(1).max(200)).min(1).max(100).describe(
        "Reporter citations.",
    ),
});
