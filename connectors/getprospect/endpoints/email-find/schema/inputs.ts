import { z } from "zod";

const zEmailFindLookup = z.object({
    full_name: z.string().min(1).describe(
        "The person's full name, instead of first_name and last_name.",
    ).optional(),
    first_name: z.string().min(1).describe("First name, with last_name.")
        .optional(),
    last_name: z.string().min(1).describe("Last name, with first_name.")
        .optional(),
    domain: z.string().min(1).describe(
        "Company website domain, e.g. acme.com. Gives the best results.",
    ).optional(),
    company: z.string().min(1).describe(
        "Company name, when the domain is not known.",
    ).optional(),
}).strict();

/** POST /email/find body (api.getprospect.com/openapi.json, 2026-12-31).
 *  GetProspect's rule, a name AND a company, as one union. */
export const zEmailFindBody = z.object({
    data: z.union([
        zEmailFindLookup.required({ full_name: true, domain: true }),
        zEmailFindLookup.required({ full_name: true, company: true }),
        zEmailFindLookup.required({
            first_name: true,
            last_name: true,
            domain: true,
        }),
        zEmailFindLookup.required({
            first_name: true,
            last_name: true,
            company: true,
        }),
    ]).describe(
        "The person (full_name, or first_name and last_name) and their " +
            "company (domain or company; domain wins when both are sent).",
    ),
}).strict();
