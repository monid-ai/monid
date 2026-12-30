import { z } from "zod";
import { zCompany, zLimit, zOffset } from "../../../schema/common.ts";

/** UTC instant the Monid API accepts on `at`. Seconds are required. */
export const zAt = z.string().regex(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/,
).describe(
    "Optional UTC instant, like 2026-11-14T12:00:00Z. Default is now.",
);

/**
 * GET /satellite-positions query — faithful mirror of the Monid API.
 * Optionality only; defaults live at the binding. `at` is not defaulted:
 * omitting it asks the API for the current instant.
 */
export const zSatellitePositionsQueryParams = z.object({
    company: zCompany.optional(),
    system: z.string().min(1).max(80).describe(
        "Optional satellite system. Example: BlueBird, BlueWalker, or AST.",
    ).optional(),
    satellite: z.string().min(1).max(80).describe(
        "Optional NORAD id, catalog name, or title substring. " +
            "Example: 61045 or BlueBird 3.",
    ).optional(),
    name: z.string().min(1).max(80).describe(
        "Optional alias for satellite when satellite is omitted.",
    ).optional(),
    id: z.string().min(1).max(80).describe(
        "Optional alias for satellite when satellite and name are omitted.",
    ).optional(),
    norad_id: z.string().regex(/^\d+$/).max(20).describe(
        "Optional exact NORAD catalog number.",
    ).optional(),
    at: zAt.optional(),
    limit: zLimit.optional(),
    offset: zOffset.optional(),
}).strict();
