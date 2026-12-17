import { z } from "zod";

export const zImageryFetchBody = z.object({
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
    target_date: z.string().describe(
        "Desired capture date in ISO-8601 UTC (e.g. '2024-06-15T00:00:00Z').",
    ),
    max_offset_days: z.number().int().min(1.0).max(3650.0).describe(
        "Maximum +/- days window to search around target_date.",
    ).optional(),
    collections: z.array(z.string()).nullable().optional(),
    tiers: z.array(
        z.enum([
            "embedding",
            "high_res_aerial",
            "medium_optical",
            "radar_sar",
            "coarse_optical",
        ]),
    ).nullable().optional(),
    max_gsd_m: z.number().gt(0.0).nullable().optional(),
    max_cloud_pct: z.number().min(0.0).max(100.0).nullable().optional(),
    prefer_sharpest: z.boolean().describe(
        "Prefer sharpest GSD within ~45-day proximity bands.",
    ).optional(),
});
