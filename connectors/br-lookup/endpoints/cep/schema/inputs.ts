import { z } from "zod";

export const zCepPathParams = z.object({
    cep: z.string().regex(/^\d{8}$/).describe(
        "Brazilian postal code, 8 digits, no hyphen. Example: 01001000.",
    ),
}).strict();
