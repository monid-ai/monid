import { z } from "zod";

/** How GetProspect finds one person: the `data` object of `/people/enrich`
 *  and `/phone/find` (api.getprospect.com/openapi.json, 2026-12-31). */
const zPersonLookup = z.object({
    linkedin_url: z.string().min(1).describe(
        "LinkedIn profile URL, e.g. https://www.linkedin.com/in/john-doe/.",
    ).optional(),
    linkedin_id: z.union([z.string().min(1), z.number().int()]).describe(
        "Numeric LinkedIn member id.",
    ).optional(),
    id: z.string().min(1).describe(
        "GetProspect person id, as returned by /people/search.",
    ).optional(),
    email: z.string().min(1).describe(
        "A known email address of the person (reverse lookup).",
    ).optional(),
    first_name: z.string().min(1).describe(
        "First name. With last_name and company_domain or company_name.",
    ).optional(),
    last_name: z.string().min(1).describe(
        "Last name. With first_name and company_domain or company_name.",
    ).optional(),
    company_domain: z.string().min(1).describe(
        "Company website domain, e.g. acme.com.",
    ).optional(),
    company_name: z.string().min(1).describe(
        "Company name, when the domain is not known.",
    ).optional(),
}).strict();

/** GetProspect's rule, at least one full identifier, as one union (the
 *  hunterio posture: a `.refine` would not survive compilation). */
export const zPersonLookupData = z.union([
    zPersonLookup.required({ linkedin_url: true }),
    zPersonLookup.required({ linkedin_id: true }),
    zPersonLookup.required({ id: true }),
    zPersonLookup.required({ email: true }),
    zPersonLookup.required({
        first_name: true,
        last_name: true,
        company_domain: true,
    }),
    zPersonLookup.required({
        first_name: true,
        last_name: true,
        company_name: true,
    }),
]).describe(
    "The person: linkedin_url, linkedin_id, id or email, or first_name with " +
        "last_name and company_domain or company_name. When several are " +
        "sent, the first of id, linkedin_id, linkedin_url, email, then name " +
        "and company is used.",
);
