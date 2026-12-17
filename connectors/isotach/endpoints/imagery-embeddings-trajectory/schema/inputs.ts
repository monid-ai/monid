import { z } from "zod";

export const zImageryEmbeddingsTrajectoryBody = z.object({
    address: z.string().min(3).max(300).nullable().describe(
        "US street address to geocode.",
    ).optional(),
    parcel_id: z.string().min(6).max(140).nullable().describe(
        "Canonical parcel id `<county_fips>:<apn>` (auto-crops to parcel bounds).",
    ).optional(),
    lat: z.number().min(-90.0).max(90.0).nullable().describe(
        "Center latitude (WGS84).",
    ).optional(),
    lon: z.number().min(-180.0).max(180.0).nullable().describe(
        "Center longitude (WGS84).",
    ).optional(),
    radius_m: z.number().min(25.0).max(5000.0).describe(
        "Half-width in meters when locating by address or lat/lon.",
    ).optional(),
    bbox: z.tuple([z.number(), z.number(), z.number(), z.number()]).nullable()
        .describe("Explicit WGS84 bounding box [west, south, east, north].")
        .optional(),
    start_year: z.number().int().min(2017.0).max(2025.0).optional(),
    end_year: z.number().int().min(2017.0).max(2025.0).optional(),
});
