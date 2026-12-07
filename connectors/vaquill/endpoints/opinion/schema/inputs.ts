import { z } from "zod";

export const zInput = z.strictObject({
    format: z.enum(["html", "text"]).optional().describe("`html` by default."),
});
