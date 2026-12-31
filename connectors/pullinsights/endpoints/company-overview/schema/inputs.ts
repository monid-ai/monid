import { z } from "zod";

/** Mirrors the `params` of a Pull Insights `company_overview` job. */
export const zCompanyOverviewBody = z.strictObject({
    domain: z.string().optional(),
    linkedin_url: z.string().url().optional(),
});
