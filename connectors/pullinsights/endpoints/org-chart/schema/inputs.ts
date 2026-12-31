import { z } from "zod";

/** Mirrors the `params` of a Pull Insights `org_chart` job. */
export const zOrgChartBody = z.strictObject({
    domain: z.string().optional(),
    linkedin_url: z.string().url().optional(),
    max_records: z.number().int().min(1).max(100).optional(),
    infer_reporting: z.boolean().optional(),
});
