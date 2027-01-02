import { z } from "zod";

/**
 * POST /api/v1/proxy/sanctions-screen body, from the published input
 * schema (https://agentsvc.io/api/v1/services/sanctions-screen). Vendor
 * defaults (threshold 0.85, limit 10) are described, not applied.
 */
export const zSanctionsScreenBody = z.strictObject({
    name: z.string().min(1).regex(/\S/).describe(
        "Person or company name to screen.",
    ),
    type: z.enum(["individual", "entity"]).optional().describe(
        "Narrow the match to people ('individual') or organisations " +
            "('entity').",
    ),
    threshold: z.number().min(0.5).max(1).optional().describe(
        "Minimum match score, 0.5 to 1. Vendor default 0.85.",
    ),
    limit: z.number().int().min(1).max(25).optional().describe(
        "Maximum number of matches to return, 1 to 25. Vendor default 10.",
    ),
});
