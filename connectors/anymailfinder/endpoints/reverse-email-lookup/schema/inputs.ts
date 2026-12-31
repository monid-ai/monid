import { z } from "zod";

/** POST /reverse-email-lookup body - the vendor mirror
 *  (anymailfinder.com/email-finder-api/docs/reverse-email-lookup,
 *  2026-12-16). */
export const zReverseEmailLookupBody = z.object({
    email: z.email().describe(
        "The email address to look up, e.g. 'jane.doe@example.com'.",
    ),
}).strict();
