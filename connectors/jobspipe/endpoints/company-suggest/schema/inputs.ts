import { z } from "zod";

/** JobsPipe `GET /v1/companies/suggest` query (the vendor's OpenAPI of
 *  2026-12-20). */
export const zJobsPipeCompanySuggestQuery = z.strictObject({
    q: z.string().min(2).max(100).describe(
        "The start of a company name, at least two characters. Example: " +
            '"example".',
    ),
    limit: z.number().int().min(1).max(10).optional().describe(
        "How many candidates to return, 1 to 10.",
    ),
});
