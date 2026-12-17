import { z } from "zod";

export const zLookupBody = z.object({
    address: z.string().max(300).nullable().describe(
        "A US street address. A coordinate pair typed here is read as coordinates.",
    ).optional(),
    lat: z.number().min(13.2).max(72.0).nullable().describe(
        "Latitude, WGS84. Send with `lon`; together they win over `address`.",
    ).optional(),
    lon: z.number().min(-180.0).max(180.0).nullable().describe(
        "Longitude, WGS84.",
    ).optional(),
    layers: z.union([z.array(z.string()), z.string()]).nullable().describe(
        "Layer names, group names (terrain, utilities, hazards, demographics, schools, crime, health, ...) or `*`. Plain words work: `gas station`, `flood zone`. Leave out for the default site profile.",
    ).optional(),
    detail: z.enum(["full", "values"]).nullable().describe(
        "`full` (default) includes structured statistical metadata (margin, interval, period, release, place, etc.) when present; `values` omits those additive attributes for compact payloads.",
    ).optional(),
});
