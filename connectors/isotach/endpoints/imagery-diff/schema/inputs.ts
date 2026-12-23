import { z } from "zod";

export const zImageryDiffBody = z.object({
    comparison_id: z.string().min(4).max(120).nullable().optional(),
    before_scene_id: z.string().min(4).max(120).nullable().optional(),
    after_scene_id: z.string().min(4).max(120).nullable().optional(),
    address: z.string().min(3).max(300).nullable().optional(),
    parcel_id: z.string().min(6).max(140).nullable().optional(),
    lat: z.number().min(-90.0).max(90.0).nullable().optional(),
    lon: z.number().min(-180.0).max(180.0).nullable().optional(),
    radius_m: z.number().min(25.0).max(5000.0).optional(),
    bbox: z.tuple([z.number(), z.number(), z.number(), z.number()]).nullable()
        .optional(),
    width: z.number().int().min(64.0).max(2048.0).optional(),
    height: z.number().int().min(64.0).max(2048.0).optional(),
    native_gsd: z.boolean().describe(
        "When true with inline before/after scenes, auto-size width/height to native GSD (up to 2048 px).",
    ).optional(),
    min_change_area_sqm: z.number().min(10.0).max(1000000.0).describe(
        "Filter out polygons smaller than this area in square meters.",
    ).optional(),
    sensitivity: z.number().min(0.0).max(1.0).describe(
        "0.0 = conservative (major changes only), 1.0 = aggressive.",
    ).optional(),
    mode: z.enum(["auto", "sota_gpu", "baseline"]).describe(
        "auto (use semantic GPU engine when available, else baseline), sota_gpu (require semantic GPU engine), or baseline (instant CPU diff).",
    ).optional(),
    prompt: z.string().max(240).nullable().describe(
        "Optional natural-language focus target (e.g. 'chiller yard expansion' or 'new graded pad').",
    ).optional(),
    run_blind_vlm_judge: z.boolean().describe(
        "Run blind visual verification on detected change polygons before record correlation.",
    ).optional(),
    correlate: z.boolean().describe(
        "Automatically join the site against permits, parcels, data centers, grid, air quality, and environmental context.",
    ).optional(),
});
