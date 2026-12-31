import { z } from "zod";

/** `POST /activity-codes` body — vendor mirror (D25). */
export const zActivityCodesBody = z.strictObject({
    terms: z.array(z.string().min(4).max(80)).min(1).max(5).describe(
        "1 to 5 words in Portuguese, 4+ letters each, e.g. ['restaurante'].",
    ),
});
