import { z } from "zod";

/** Request body for `POST /tools/find_candidates`. */
export const zFindCandidatesBody = z.object({
    input: z.string().min(1).describe(
        "Job description, informal hiring brief, or a public github.com " +
            "repository URL.",
    ),
    limit: z.number().int().min(1).max(50).optional().describe(
        "Maximum number of candidates to return (1-50). Defaults to 20 " +
            "server-side when omitted.",
    ),
    exclude: z.array(z.string()).optional().describe(
        "GitHub logins, organization names, or candidate identifiers to " +
            "exclude from results.",
    ),
    location: z.string().optional().describe(
        "Optional location filter — city, US state, country name, or ISO " +
            "country code. Hard-filters results to matching normalized locations.",
    ),
});
