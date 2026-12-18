import { z } from "zod";

export const zImageryComparisonsCreateBody = z.object({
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
    before_scene_id: z.string().min(4).max(120),
    after_scene_id: z.string().min(4).max(120),
    width: z.number().int().min(64.0).max(2048.0).optional(),
    height: z.number().int().min(64.0).max(2048.0).optional(),
    native_gsd: z.boolean().describe(
        "When true, automatically size width/height to match the sharpest scene's native GSD (up to 2048 px).",
    ).optional(),
    target_crs: z.string().nullable().describe(
        "Defaults to local UTM EPSG for metric alignment.",
    ).optional(),
    style: z.enum([
        "true_color",
        "true_color_enhanced",
        "false_color_nir",
        "swir_construction",
        "ndvi",
        "bsi_bare_soil",
        "ndwi_water",
        "sar_vv_vh",
    ]).optional(),
});
