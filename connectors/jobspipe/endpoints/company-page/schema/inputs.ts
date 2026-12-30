import { z } from "zod";

/** JobsPipe `GET /v1/jobs/companies/{key}` query (the vendor's OpenAPI of
 *  2026-12-20); the key is `zCompanyKeyPath`. */
export const zJobsPipeCompanyPageQuery = z.strictObject({
    sections: z.string().optional().describe(
        "Comma-separated sections to return: header, trends, subsidiaries, " +
            "tech_changes, facts, offices, peers, layoffs, hiring_monthly. " +
            "All by default. The price does not depend on it.",
    ),
});
