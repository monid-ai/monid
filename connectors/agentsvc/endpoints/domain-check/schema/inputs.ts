import { z } from "zod";

/**
 * POST /api/v1/proxy/domain-check body, from the published input schema
 * (https://agentsvc.io/api/v1/services/domain-check).
 */
export const zDomainCheckBody = z.strictObject({
    domain: z.string().min(1).regex(/^\S+$/).describe(
        "Domain name, for example example.com.",
    ),
});
