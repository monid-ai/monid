import { z } from "zod";

export const zDataCentersStatsBody = z.object({
    where: z.object({
        state: z.string().regex(new RegExp("^[A-Za-z]{2}$")).nullable()
            .describe("Two-letter USPS code (states, DC, PR).").optional(),
        county_fips: z.string().regex(new RegExp("^[0-9]{5}$")).nullable()
            .describe("5-digit county FIPS (with state).").optional(),
        lat: z.number().min(13.2).max(72.0).nullable().optional(),
        lng: z.number().min(-180.0).max(-65.0).nullable().optional(),
        radius_m: z.number().gt(0.0).nullable().describe(
            "With lat and lng; at most 50,000.",
        ).optional(),
        geojson: z.record(z.string(), z.unknown()).nullable().describe(
            "A GeoJSON Polygon or MultiPolygon (WGS84), at most 2,000 positions.",
        ).optional(),
    }),
    filters: z.object({
        status: z.array(z.unknown()).min(1).nullable().describe(
            "Unset: every status.",
        ).optional(),
        kind: z.array(z.unknown()).min(1).nullable().describe(
            "Unset: every kind.",
        ).optional(),
        operator: z.string().min(1).max(200).nullable().describe(
            "Facilities whose operator contains this text (case-insensitive).",
        ).optional(),
    }).optional(),
    group_by: z.enum(["state", "county", "status", "kind", "operator"])
        .optional(),
    measures: z.array(z.enum(["facilities", "capacity_mw_total"])).min(1)
        .optional(),
    limit: z.number().int().min(0.0).max(500.0).describe(
        "Groups returned, largest first.",
    ).optional(),
});
