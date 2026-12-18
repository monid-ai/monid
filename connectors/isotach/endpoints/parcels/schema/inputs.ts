import { z } from "zod";

export const zParcelsBody = z.object({
    address: z.string().max(300).nullable().describe(
        "A US street address. A coordinate pair typed here is read as coordinates.",
    ).optional(),
    lat: z.number().min(13.2).max(72.0).nullable().describe(
        "Latitude, WGS84. Send with `lon`; together they win over `address`.",
    ).optional(),
    lon: z.number().min(-180.0).max(180.0).nullable().describe(
        "Longitude, WGS84.",
    ).optional(),
    fields: z.union([z.array(z.string()), z.string()]).nullable().describe(
        "Field names, group names (parcel, zoning, valuation, power, ...) or `*`. Leave out for the `parcel` group.",
    ).optional(),
});
