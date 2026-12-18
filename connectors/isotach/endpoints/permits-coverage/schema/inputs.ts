import { z } from "zod";

export const zPermitsCoverageQueryParams = z.object({
    state: z.string().regex(new RegExp("^[A-Za-z]{2}$")).describe(
        "Two-letter USPS state code.",
    ),
    county_fips: z.string().regex(new RegExp("^[0-9]{5}$")).nullable()
        .optional(),
    authority_id: z.string().min(1).max(200).nullable().optional(),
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
    ]).nullable().optional(),
});
