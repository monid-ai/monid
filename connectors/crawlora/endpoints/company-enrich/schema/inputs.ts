import { z } from "zod";

/** GET /company/enrich query params: the vendor mirror
 *  (https://api.crawlora.net/swagger/doc.json, 2026-12-28). */
export const zCompanyEnrichQueryParams = z.object({
    domain: z.string().describe(
        "Set either domain or linkedin_url. Example: stripe.com",
    ).optional(),
    linkedin_url: z.string().describe(
        "LinkedIn company page URL; set either domain or linkedin_url. Example: https://www.linkedin.com/company/stripe",
    ).optional(),
}).strict();
