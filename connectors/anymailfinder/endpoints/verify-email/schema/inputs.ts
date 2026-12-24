import { z } from "zod";

/** POST /verify-email body - the vendor mirror
 *  (anymailfinder.com/email-finder-api/docs/verify-email, 2026-12-16). */
export const zVerifyEmailBody = z.object({
    email: z.email().describe(
        "The email address to verify, e.g. 'jane.doe@example.com'.",
    ),
}).strict();
