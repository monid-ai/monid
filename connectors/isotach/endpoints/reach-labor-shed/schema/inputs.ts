import { z } from "zod";

export const zReachLaborShedBody = z.object({
    origin: z.string().describe(
        'The centre of the shed. A street address with city and state or ZIP, or a coordinate written "lat,lon" (e.g. "40.63,-73.97"). Never a place name.',
    ),
    minutes: z.number().int().min(5.0).max(90.0).describe(
        "Drive time, 5 to 90 minutes.",
    ),
    estimate: z.boolean().describe(
        "Size the shed by straight-line rings, without routing.",
    ).optional(),
    demographics: z.boolean().describe("Add age, income and education medians.")
        .optional(),
    fields: z.array(
        z.enum([
            "drive_time_labor_force",
            "drive_time_people_estimate",
            "drive_time_employed",
            "drive_time_unemployed",
            "drive_time_unemployment_pct",
            "drive_time_people_age_25_54",
            "drive_time_households",
            "drive_time_bachelors_or_higher_pct",
            "drive_time_median_income_usd",
            "drive_time_median_home_value_usd",
            "drive_time_median_year_built",
            "drive_time_median_income_age_45_64_usd",
            "drive_time_median_income_age_65_plus_usd",
            "drive_time_workers_by_industry",
            "drive_time_manufacturing_workers",
            "drive_time_jobs",
        ]),
    ).max(16).describe(
        "Drive-time fields to answer, summed over the census tracts the drive reaches (five-year estimates; the five medians are our estimates from the summed brackets; drive_time_jobs counts the jobs located in those tracts): drive_time_labor_force, drive_time_people_estimate, drive_time_employed, drive_time_unemployed, drive_time_unemployment_pct, drive_time_peo...",
    ).optional(),
});
