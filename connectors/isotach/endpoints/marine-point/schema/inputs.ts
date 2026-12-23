import { z } from "zod";

export const zMarinePointBody = z.object({
    lat: z.number().min(-90.0).max(90.0).describe(
        "Latitude, WGS84 decimal degrees (-90 to 90).",
    ),
    lng: z.number().min(-180.0).max(180.0).describe(
        "Longitude, WGS84 decimal degrees (-180 to 180).",
    ),
    fields: z.array(z.string()).min(1).max(50).nullable().describe(
        "Marine field names (see GET /v1/marine/meta/fields). Omit for every marine field.",
    ).optional(),
    as_of: z.string().nullable().describe(
        "Answer as the data store held the data on this date. Omit for the current data.",
    ).optional(),
});
