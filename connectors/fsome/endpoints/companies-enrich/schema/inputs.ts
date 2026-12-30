import { z } from "zod";

const zCompany = z.object({
    domain: z.string().min(1).describe("Company website domain.").optional(),
    linkedin_url: z.string().min(1).describe("LinkedIn company page URL.")
        .optional(),
    allow_empty: z.boolean().describe(
        "true answers 200 with found: false when nothing matches; false answers 404.",
    ).default(true),
}).strict();

/** POST /companies/enrich body (https://fsome.com/api-docs, 2026-12-30). */
export const zBody = z.union([
    zCompany.required({ domain: true }),
    zCompany.required({ linkedin_url: true }),
]).describe("Provide domain or linkedin_url.");
