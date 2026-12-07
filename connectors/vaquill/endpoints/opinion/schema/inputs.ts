import { z } from "zod";

export const zInput = z.object({
    format: z.enum(["html", "text"]).optional().describe("`html` by default."),
});
