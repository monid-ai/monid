import { z } from "zod";

/** `GET /v1/indeed/jobs/search` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zIndeedSearchJobsQueryParams = z.object({
    query: z.string().min(1).max(200).regex(new RegExp("\\S")).describe(
        "Job title, skill or company, as typed into Indeed.",
    ),
    location: z.string().min(1).max(200).regex(new RegExp("\\S")).describe(
        "City, state or postcode (`Austin, TX`); leave out to search the whole country.",
    ).optional(),
    radius: z.number().int().min(0).max(100).describe(
        "Distance around `location`; 0 keeps to that place. Ignored without `location`.",
    ).optional(),
    radius_unit: z.enum(["miles", "kilometers"]).describe(
        "Unit of `radius`: `miles` or `kilometers`.",
    ).optional(),
    country: z.enum([
        "ae",
        "ar",
        "at",
        "au",
        "be",
        "bh",
        "br",
        "ca",
        "ch",
        "cl",
        "cn",
        "co",
        "cr",
        "cz",
        "de",
        "dk",
        "ec",
        "eg",
        "es",
        "fi",
        "fr",
        "gb",
        "gr",
        "hk",
        "hu",
        "id",
        "ie",
        "il",
        "in",
        "it",
        "jp",
        "kr",
        "kw",
        "lu",
        "ma",
        "mx",
        "my",
        "ng",
        "nl",
        "no",
        "nz",
        "om",
        "pa",
        "pe",
        "ph",
        "pk",
        "pl",
        "pt",
        "qa",
        "ro",
        "sa",
        "se",
        "sg",
        "th",
        "tr",
        "tw",
        "ua",
        "us",
        "uy",
        "ve",
        "vn",
        "za",
    ]).describe(
        "Indeed country site, as an ISO code, lowercase (`gb` is the UK).",
    ).optional(),
    sort: z.enum(["relevance", "date"]).describe(
        "`relevance`, or `date` to favour recent postings; Indeed does not order the page strictly by date.",
    ).optional(),
    limit: z.number().int().min(1).max(25).describe(
        "Jobs to return, up to 25 per call.",
    ).optional(),
    cursor: z.string().max(1000).regex(new RegExp("^[A-Za-z0-9+/=_-]*$"))
        .describe(
            "`pagination.next_cursor` or `previous_cursor` of the last page; send the same search and `limit` with it.",
        ).optional(),
    job_type: z.array(
        z.enum([
            "full_time",
            "part_time",
            "contract",
            "permanent",
            "temporary",
            "temp_to_hire",
            "internship",
            "prn",
            "travel_nursing",
        ]),
    ).max(9).describe(
        "`full_time`, `part_time`, `contract`, `permanent`, `temporary`, `temp_to_hire`, `internship`, `prn` or `travel_nursing`; repeat for jobs of any of them.",
    ).optional(),
    work_setting: z.array(z.enum(["remote", "hybrid", "in_person", "office"]))
        .max(4).describe(
            "`remote`, `hybrid`, `in_person` or `office`; repeat for jobs with any of them.",
        ).optional(),
    experience_level: z.array(z.enum(["entry", "mid", "senior"])).max(3)
        .describe("`entry`, `mid` or `senior`; repeat for jobs at any of them.")
        .optional(),
    attribute: z.array(z.string().regex(new RegExp("^[A-Z0-9]{5}$"))).max(10)
        .describe(
            "Attribute `code` from a job (skill, benefit, licence), such as `7ZM5D`; repeat for jobs carrying every code.",
        ).optional(),
    occupation: z.array(z.string().regex(new RegExp("^[A-Z0-9]{5}$"))).max(5)
        .describe(
            "Occupation `code` from a job's `occupations`, such as `KWWHK`; repeat for jobs in every one.",
        ).optional(),
    exclude_job_type: z.array(
        z.enum([
            "full_time",
            "part_time",
            "contract",
            "permanent",
            "temporary",
            "temp_to_hire",
            "internship",
            "prn",
            "travel_nursing",
        ]),
    ).max(9).describe("Job types to leave out, from the `job_type` values.")
        .optional(),
    exclude_attribute: z.array(z.string().regex(new RegExp("^[A-Z0-9]{5}$")))
        .max(10).describe(
            "Attribute `code` to leave out, such as `AYY4J`; jobs carrying any of them drop.",
        ).optional(),
    exclude_company: z.array(z.string().regex(new RegExp("^[0-9a-f]{16}$")))
        .max(10).describe("Company `key` whose jobs to leave out.").optional(),
    posted_within_days: z.union([
        z.literal(1),
        z.literal(3),
        z.literal(7),
        z.literal(14),
    ]).describe("Only jobs that reached Indeed this many days ago or less.")
        .optional(),
    min_salary: z.number().int().min(1).max(2147483647).describe(
        "Minimum yearly pay in the country's currency; Indeed annualises hourly pay.",
    ).optional(),
}).strict();
