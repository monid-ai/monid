import { z } from "zod";
import { zCompanyName, zDomain } from "../../../schema/common.ts";

/** POST /find-email/company body - the vendor mirror
 *  (anymailfinder.com/email-finder-api/docs/find-company-email,
 *  2026-12-16). A company (domain or company_name); bound as a union in
 *  endpoint.ts. */
export const zFindCompanyEmailsBody = z.object({
    domain: zDomain.optional(),
    company_name: zCompanyName.optional(),
    email_type: z.enum(["any", "generic", "personal"]).describe(
        "Which addresses to return: 'any' (the default) both kinds, " +
            "'generic' only role mailboxes like info@ or sales@, 'personal' " +
            "only employees' work addresses.",
    ).optional(),
}).strict();
