import { z } from "zod";

export const zImageryUnderstandBody = z.object({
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
    scene_id: z.string().min(4).max(120).nullable().describe(
        "Optional explicit scene_id to inspect; otherwise selects the sharpest recent usable capture.",
    ).optional(),
    target_date: z.string().nullable().describe(
        "Optional target capture date (ISO-8601 UTC) when scene_id is omitted; defaults to latest usable capture.",
    ).optional(),
    width: z.number().int().min(256.0).max(1536.0).optional(),
    height: z.number().int().min(256.0).max(1536.0).optional(),
    native_gsd: z.boolean().describe(
        "When true, automatically size width/height to native GSD (512 to 1536 px) for sharp rooftop detail.",
    ).optional(),
    question: z.string().max(320).nullable().describe(
        "Optional natural-language inspection question answered strictly from the observed imagery.",
    ).optional(),
    correlate: z.boolean().describe(
        "Automatically join the site against parcels, permits, data centers, grid, and multi-hazard context.",
    ).optional(),
});
