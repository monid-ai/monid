import { z } from "zod";

/** `GET /indeed/jobs` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zIndeedJobsQueryParams = z.object({
    query: z.string().min(1).max(500).describe("Job search query"),
    location: z.string().min(1).max(200).describe("Location for job search")
        .optional(),
    country: z.string().min(2).max(2).describe(
        "2-letter country code (e.g., US, UK, DE)",
    ).optional(),
    radius: z.number().int().min(0).max(100).describe("Search radius (0-100)")
        .optional(),
    radius_unit: z.enum(["MILES", "KILOMETERS"]).describe(
        "Radius unit (MILES or KILOMETERS)",
    ).optional(),
    job_type: z.enum([
        "full_time",
        "part_time",
        "contract",
        "internship",
        "remote",
    ]).describe("Job type (full_time, part_time, contract, internship, remote)")
        .optional(),
    sort: z.enum(["relevance", "date"]).describe(
        "Sort order (relevance or date)",
    ).optional(),
    limit: z.number().int().min(1).max(100).describe("Results per page (1-100)")
        .optional(),
    cursor: z.string().min(1).describe(
        "Pagination cursor from previous response",
    )
        .optional(),
    hl: z.string().min(2).max(2).describe(
        "Interface language for results. 2-letter language code (e.g., en, de, fr, es). Default: en",
    ).optional(),
    gl: z.string().min(2).max(2).describe(
        "Geolocation/country for localized results. 2-letter country code (e.g., US, DE, GB, FR). Default: US",
    ).optional(),
}).strict();
