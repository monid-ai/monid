import { z } from "zod";

export const zReachNearestBody = z.object({
    origin: z.string().describe(
        'Where to measure from. A street address with city and state or ZIP, or a coordinate written "lat,lon" (e.g. "40.63,-73.97"). Never a place name.',
    ),
    set: z.string().describe(
        "What to find: substation, power_plant, airport, seaport, rail_line, urban_center, hospital or data_center.",
    ),
    n: z.number().int().min(1.0).max(25.0).optional(),
    filters: z.record(
        z.string(),
        z.union([z.number(), z.string(), z.array(z.string())]),
    ).nullable().describe('Set-specific, e.g. {"min_kv": 230}.').optional(),
    mode: z.string().describe("driving or straightline.").optional(),
    radius_m: z.number().min(1.0).max(50000.0).nullable().describe(
        "data_center only (default 160 km).",
    ).optional(),
    count_only: z.boolean().describe(
        "data_center only: return the count, not the list.",
    ).optional(),
});
