import { z } from "zod";

/** JobsPipe `GET /v1/jobs/companies/{key}/changes` query (the vendor's
 *  OpenAPI of 2026-12-20); the key is `zCompanyKeyPath`. */
export const zJobsPipeCompanyChangesQuery = z.strictObject({
    since: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe(
        "The first day of the window, YYYY-MM-DD (UTC), at most 365 days " +
            "back. The window ends today.",
    ),
});
