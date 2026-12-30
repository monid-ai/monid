import { z } from "zod";
import { zCompany, zLimit, zOffset } from "../../../schema/common.ts";

/**
 * GET /spectrum-map query — faithful mirror of the Monid API.
 * Optionality only; defaults live at the binding.
 */
export const zSpectrumMapQueryParams = z.object({
    company: zCompany.optional(),
    system: z.string().min(1).max(80).describe(
        "Optional satellite system. Example: BlueBird, BlueWalker, or AST.",
    ).optional(),
    country: z.string().min(1).max(40).describe(
        "Optional ISO 3166-1 alpha-2 code or country name, any case. " +
            "Example: BR or Brazil.",
    ).optional(),
    band: z.string().min(1).max(40).describe(
        "Optional band name substring. Example: S-band.",
    ).optional(),
    limit: zLimit.optional(),
    offset: zOffset.optional(),
}).strict();
