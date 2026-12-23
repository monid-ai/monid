import { z } from "zod";

export const zImagerySearchBody = z.object({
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
    start: z.string().describe(
        "Start of half-open capture window [start, end) in ISO-8601 UTC.",
    ).optional(),
    end: z.string().describe("Exclusive end of capture window in ISO-8601 UTC.")
        .optional(),
    collections: z.array(z.string()).nullable().describe(
        "Optional subset of collection IDs.",
    ).optional(),
    tiers: z.array(
        z.enum([
            "embedding",
            "high_res_aerial",
            "medium_optical",
            "radar_sar",
            "coarse_optical",
        ]),
    ).nullable().describe("Optional subset of imagery tiers.").optional(),
    max_gsd_m: z.number().gt(0.0).nullable().describe(
        "Maximum ground sample distance in meters.",
    ).optional(),
    max_cloud_pct: z.number().min(0.0).max(100.0).nullable().describe(
        "Maximum cloud cover %.",
    ).optional(),
    limit: z.number().int().min(1.0).max(200.0).optional(),
});
