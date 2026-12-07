import { z } from "zod";

export const zInput = z.strictObject({
    include: z.enum(["coverage", "coverage.years"]).optional().describe(
        "Add coverage figures.",
    ),
});
