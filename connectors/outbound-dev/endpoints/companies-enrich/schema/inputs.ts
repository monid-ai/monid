import { z } from "zod";

/**
 * The company enrichment's body: website domains and nothing else, STRICT
 * (design D25). `toRequest` turns them into the company search's `domains`
 * filter and states a `limit` of one company a domain.
 */
export const zEnrichCompaniesBody = z.strictObject({
    domains: z.array(z.string().min(1).max(253)).min(1).max(100).describe(
        "The companies' website domains, 1 to 100, e.g. " +
            '`["maersk.com"]`. Charged per company found.',
    ),
});
