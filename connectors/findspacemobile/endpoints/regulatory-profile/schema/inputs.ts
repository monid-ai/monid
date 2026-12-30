import { z } from "zod";
import { zCompany, zLimit, zOffset } from "../../../schema/common.ts";

/**
 * GET /regulatory-profile query — a regulatory profile for a company
 * and/or satellite system. Optionality only. At least one of company
 * or system is required; that cross-field rule cannot survive JSON
 * Schema compile, so it is documented in the endpoint notes.
 */
export const zRegulatoryProfileQueryParams = z.object({
    company: zCompany.optional(),
    system: z.string().min(1).max(80).describe(
        "Satellite system or constellation name. Example: BlueBird, " +
            "Starlink, or Iridium.",
    ).optional(),
    limit: zLimit.optional(),
    offset: zOffset.optional(),
}).strict();
