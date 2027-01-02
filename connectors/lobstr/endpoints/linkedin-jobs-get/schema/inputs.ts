import { z } from "zod";

/**
 * linkedin/jobs/get 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/linkedin/jobs/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zLinkedinJobsGetOptions = z.strictObject({
    "job": z.union([z.string().min(1).max(500), z.number().int()]).describe(
        'The job: its id on LinkedIn, a number (the `id` of lobstr#linkedin/jobs/search), or its link (https://www.linkedin.com/jobs/view/data-engineer-at-amazon-4493232607, or a search\'s link that shows it, with `currentJobId`). Example: "4493232607".',
    ),
});
