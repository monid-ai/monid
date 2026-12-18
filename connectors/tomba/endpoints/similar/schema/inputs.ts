import { z } from "zod";
import { zCompanyName, zDomain } from "../../../schema/common.ts";

/** GET /similar query — the vendor mirror (docs.tomba.io api/domain#similar,
 *  2026-11-11). Send `domain` or `company`; bound as a union in
 *  endpoint.ts. `limit` is left out (design D6): it never changes the page,
 *  only the price. */
export const zSimilarQueryParams = z.object({
    domain: zDomain.optional(),
    company: zCompanyName.describe(
        "Company name, such as 'Stripe'. When Tomba knows the company, its " +
            "domain is used, even if you also send domain.",
    ).optional(),
    page: z.number().int().min(1).describe(
        "Page number, starting at 1 (default 1). Each page has up to 25 " +
            "companies.",
    ).optional(),
}).strict();
