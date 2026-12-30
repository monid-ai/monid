import { z } from "zod";

/**
 * GET /profiles query — a regulatory profile for a company and/or
 * satellite system. Optionality only. At least one of company or
 * system should be sent; that cross-field rule cannot survive JSON
 * Schema compile, so it is documented in the endpoint notes.
 */
export const zProfileQueryParams = z.object({
    company: z.string().min(1).max(200).describe(
        "Operator or company name. Example: AST SpaceMobile.",
    ).optional(),
    system: z.string().min(1).max(200).describe(
        "Satellite system or constellation name. Example: SpaceMobile.",
    ).optional(),
}).strict();
