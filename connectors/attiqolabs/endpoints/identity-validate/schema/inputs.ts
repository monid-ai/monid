import { z } from "zod";

export const zIdentityValidateBody = z.object({
    kind: z.enum(["gstin", "pan", "ifsc"]).describe(
        "Identifier type to validate structurally: 'gstin', 'pan', or 'ifsc'.",
    ),
    value: z.string().min(1).max(40).describe(
        "Raw identifier value (for example a 15-character GSTIN, 10-character PAN, or 11-character IFSC).",
    ),
}).strict();
