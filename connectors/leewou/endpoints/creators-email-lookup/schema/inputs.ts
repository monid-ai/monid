import { z } from "zod";

/** Leewou `POST /v1/creators/email-lookup` body (OpenAPI
 *  `EmailLookupRequest`, https://api.leewou.com/v1/openapi.json, 2026-12-09). */
export const zEmailLookupBody = z.strictObject({
    emails: z.array(z.string().max(254)).min(1).max(25).describe(
        "1 to 25 email addresses. Case doesn't matter; duplicates are merged.",
    ),
});
