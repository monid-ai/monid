import { z } from "zod";

/** POST /api/enrichments/verify_email body — the vendor mirror
 *  (https://api.skael.de/openapi.json, read 2026-12-26). */
export const zVerifyEmailBody = z.object({
    email: z.string().email().max(255).describe(
        "The email address to verify.",
    ),
}).strict();
