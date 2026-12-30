import { z } from "zod";

const zPerson = z.object({
    email: z.string().min(3).describe("Work email.").optional(),
    linkedin_url: z.string().min(1).describe("LinkedIn profile URL.")
        .optional(),
    name: z.string().min(1).describe("Full name, together with domain.")
        .optional(),
    domain: z.string().min(1).describe(
        "Company website domain, together with name.",
    ).optional(),
    allow_empty: z.boolean().describe(
        "true answers 200 with found: false when nothing matches; false answers 404.",
    ).default(true),
}).strict();

/** POST /contacts/enrich body (https://fsome.com/api-docs, 2026-12-30). */
export const zBody = z.union([
    zPerson.required({ email: true }),
    zPerson.required({ linkedin_url: true }),
    zPerson.required({ name: true, domain: true }),
]).describe("Provide email, linkedin_url, or name together with domain.");
