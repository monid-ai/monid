import { z } from "zod";

export const zPermitsAuthoritiesQueryParams = z.object({
    lat: z.number().min(13.2).max(72.0).nullable().optional(),
    lng: z.number().min(-180.0).max(180.0).nullable().optional(),
    state: z.string().regex(new RegExp("^[A-Za-z]{2}$")).nullable().describe(
        "Two-letter USPS state code.",
    ).optional(),
    county_fips: z.string().regex(new RegExp("^[0-9]{5}$")).nullable()
        .optional(),
    parcel_id: z.string().min(1).max(200).nullable().describe(
        "The county's parcel number; send state and county_fips with it.",
    ).optional(),
    program: z.enum([
        "building",
        "electrical",
        "mechanical",
        "plumbing",
        "demolition",
        "occupancy",
        "planning",
        "health",
        "grading_row",
        "fire_hazmat",
        "air",
        "water_npdes",
        "stormwater",
        "wetlands_404",
        "energy_siting",
        "oil_gas",
        "public_land_row",
        "telecom_faa",
    ]).nullable().describe(
        "Only authorities collected for this program (or not collected at all), with coverage for it.",
    ).optional(),
});
