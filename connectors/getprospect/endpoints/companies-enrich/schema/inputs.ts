import { z } from "zod";

const zCompanyLookup = z.object({
    domain: z.string().min(1).describe(
        "Company website domain, e.g. stripe.com.",
    ).optional(),
    linkedin_url: z.string().min(1).describe(
        "LinkedIn company page URL.",
    ).optional(),
    linkedin_id: z.union([z.string().min(1), z.number().int()]).describe(
        "Numeric LinkedIn company id.",
    ).optional(),
    id: z.string().min(1).describe(
        "GetProspect company id, as returned by the search endpoints.",
    ).optional(),
    name: z.string().min(1).describe(
        "Company name. Less exact than a domain or a LinkedIn URL.",
    ).optional(),
}).strict();

/** POST /companies/enrich body (api.getprospect.com/openapi.json,
 *  2026-12-31). GetProspect's rule, at least one identifier, as one union. */
export const zCompaniesEnrichBody = z.object({
    data: z.union([
        zCompanyLookup.required({ domain: true }),
        zCompanyLookup.required({ linkedin_url: true }),
        zCompanyLookup.required({ linkedin_id: true }),
        zCompanyLookup.required({ id: true }),
        zCompanyLookup.required({ name: true }),
    ]).describe(
        "The company: domain, linkedin_url, linkedin_id, id or name. When " +
            "several are sent, the first of id, linkedin_id, linkedin_url, " +
            "domain, name is used.",
    ),
}).strict();
