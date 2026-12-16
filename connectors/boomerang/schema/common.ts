import { z } from "zod";

/**
 * Provider-shared input fragments — the faithful mirror of Boomerang's own
 * request fields (`POST /api/v1/requests/single`). Shape checks on the URL
 * itself are Boomerang's: a malformed or non-LinkedIn URL is answered 400
 * before any lookup runs and nothing is charged, so no pattern is
 * duplicated here (a stricter copy could only drift and refuse URL forms
 * Boomerang accepts).
 */
export const zLinkedinMemberUrl = z.string().min(1).describe(
    "A LinkedIn member profile URL, e.g. https://www.linkedin.com/in/satyanadella",
);

export const zLinkedinCompanyUrl = z.string().min(1).describe(
    "A LinkedIn company page URL, e.g. https://www.linkedin.com/company/stripe " +
        "(a numeric company-id URL works too)",
);
