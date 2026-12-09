import { z } from "zod";

/** GET /v1/jobs/{id} — vendor parameter mirror
 *  (https://jobpostingsapi.com/docs/getjobbyid). */
export const zGetJobPathParams = z.object({
    id: z.string().min(1).describe(
        "Canonical JobPostings API job id (e.g. 'j_o77mgqbdikjahoh3' or 'j_gh_stripe_8397983') returned by Search Job Postings or Company Open Jobs.",
    ),
}).strict();

export const zGetJobQueryParams = z.object({
    include_description: z.boolean().describe(
        "Include full job description body (default true).",
    ).optional(),
}).strict();
