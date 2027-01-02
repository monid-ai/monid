import { z } from "zod";

/** POST /v2/contact/email/verify body (public v2, 2026-12), without
 *  `webhookUrl`: the lifecycle reads the verdict itself. */
export const zContactEmailVerifyBody = z.object({
    email: z.email().describe(
        "The email address to verify, e.g. 'jane@acme.com'.",
    ),
}).strict();
