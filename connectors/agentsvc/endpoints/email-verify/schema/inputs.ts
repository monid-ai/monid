import { z } from "zod";

/**
 * POST /api/v1/proxy/email-verify body, from the published input schema
 * (https://agentsvc.io/api/v1/services/email-verify).
 */
export const zEmailVerifyBody = z.strictObject({
    email: z.string().min(3).regex(/^\S+@\S+$/).describe(
        "Email address to verify.",
    ),
});
