import { z } from "zod";

export const zZaptollFloodZoneQueryParams = z.object({
    address: z.string().min(1).max(200).optional().describe(
        "Full US street address with house number, street, city, and state or ZIP. Send this or lat and lon. Example: 233 S Wacker Dr, Chicago, IL 60606.",
    ),
    lat: z.number().min(-90).max(90).optional().describe(
        "Latitude in decimal degrees (WGS84). Use with lon instead of address. Example: 41.8781.",
    ),
    lon: z.number().min(-180).max(180).optional().describe(
        "Longitude in decimal degrees (WGS84), negative in the western hemisphere. Use with lat. Example: -87.6298.",
    ),
});
