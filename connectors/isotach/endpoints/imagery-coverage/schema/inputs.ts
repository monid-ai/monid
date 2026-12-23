import { z } from "zod";

export const zImageryCoverageBody = z.object({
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
    start: z.string().optional(),
    end: z.string().optional(),
    profile: z.enum(["viewing", "change_detection", "high_res_building"])
        .optional(),
    collections: z.array(z.string()).nullable().optional(),
    validate_pixels: z.boolean().describe(
        "Fetch & verify real clipped pixels to distinguish catalog hits from blank/clouded tiles.",
    ).optional(),
    validation_sample_limit: z.number().int().min(1.0).max(12.0).optional(),
});
