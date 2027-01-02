import { z } from "zod";

/** POST /v1/emails/verify body: 1-10 addresses. */
export const zEmailsVerifyBody = z.object({
    emails: z.array(z.email()).min(1).max(10).describe(
        "1 to 10 email addresses. One verdict per entry, in order; a " +
            "repeated address is verified and charged once.",
    ),
}).strict();
