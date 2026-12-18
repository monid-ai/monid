import { z } from "zod";

export const zImageryPortfolioTriageBody = z.object({
    vertical: z.enum(["insurance", "finance", "government"]).describe(
        "Scoring perspective: insurance, finance, or government.",
    ).optional(),
    sites: z.array(z.object({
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
        bbox: z.tuple([z.unknown(), z.unknown(), z.unknown(), z.unknown()])
            .nullable().describe(
                "Explicit WGS84 bounding box [west, south, east, north].",
            ).optional(),
        site_id: z.string().min(1).max(80).nullable().describe(
            "Caller-supplied identifier.",
        ).optional(),
        label: z.string().max(160).nullable().describe(
            "Human-readable site label.",
        ).optional(),
        since_date: z.string().nullable().describe(
            "Optional baseline date (ISO-8601 UTC) for visual change detection on this site.",
        ).optional(),
        claimed_progress_pct: z.number().int().min(0.0).max(100.0).nullable()
            .describe(
                "Optional borrower-claimed construction progress % (0-100) to flag draw discrepancies.",
            ).optional(),
    })).min(1).max(50),
    run_change_check: z.boolean().describe(
        "When true, compares the latest high-res capture against since_date for physical changes.",
    ).optional(),
    default_since_date: z.string().nullable().describe(
        "Default baseline date (ISO-8601 UTC) for sites without a per-site since_date (defaults to 3 years ago).",
    ).optional(),
});
