import { z } from "zod";

export const zImageryTimelineBody = z.object({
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
    granularity: z.enum(["year", "month", "week", "capture"]).optional(),
    verify_pixels: z.boolean().describe(
        "When true, pixel-verify top candidates per period and skip blank or clouded tiles automatically.",
    ).optional(),
    max_verify_periods: z.number().int().min(1.0).max(60.0).describe(
        "Maximum number of non-empty periods to pixel-verify when verify_pixels is true.",
    ).optional(),
});
