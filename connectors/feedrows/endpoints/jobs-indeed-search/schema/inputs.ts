import { z } from "zod";

/** GET /jobs/indeed/search query params, mirrored from
 *  https://feedrows.com/openapi.json (2026-12-30). */
export const zJobsIndeedSearchQueryParams = z.object({
    keywords: z.string().min(1).max(200).describe(
        "Words to search for: a job title, skill or company (`nurse`). " +
            "`keywords` or `location` is required for the first page (or " +
            "`url`); later pages need only `cursor`.",
    ).optional(),
    location: z.string().min(1).max(200).describe(
        "A city, state, postal code or region on the country site " +
            "(`Austin, TX`, `London`).",
    ).optional(),
    country: z.string().min(1).max(40).describe(
        "Indeed's country site, as a two-letter code (`US`, `GB`, `CA`, " +
            "`IN`, `DE`, `AU`, …; 62 countries). Default `US`, or the link's.",
    ).optional(),
    radius: z.number().int().min(0).max(200).describe(
        "Distance from the location, in the site's unit (miles or km), 0 " +
            "to 200. Default 25.",
    ).optional(),
    sort: z.enum(["relevance", "date"]).describe(
        "`relevance` (the default) or `date` (newest first).",
    ).optional(),
    job_type: z.string().min(1).max(40).describe(
        "One job type: `full_time`, `part_time`, `permanent`, `contract`, " +
            "`temporary`, `internship`, `seasonal`, `apprenticeship`, " +
            "`fixed_term`, `casual`, `per_diem`, `prn`, `freelance`, " +
            "`graduate` or `volunteer`.",
    ).optional(),
    remote: z.boolean().describe("Remote jobs only. Default False.").optional(),
    date_posted: z.string().min(1).max(20).describe(
        "How recently the jobs were posted: `hour`, `day`, `3days`, " +
            "`week`, `2weeks`, `month`, `any`, or a number of hours or days " +
            "(`12h`, `5d`; a bare number is days).",
    ).optional(),
    limit: z.number().int().min(1).max(50).describe(
        "Jobs per page, 1 to 50. Default 20.",
    ).optional(),
    url: z.string().min(1).max(2000).describe(
        "An Indeed job search link " +
            "(`https://www.indeed.com/jobs?q=nurse&l=Austin%2C+TX`), with its " +
            "filters. Fields given beside it replace the link's.",
    ).optional(),
    cursor: z.string().min(1).max(4000).describe(
        "The `next_cursor` of the previous page, exactly as returned. " +
            "Leave it out for the first page; it carries the whole search, so " +
            "send it alone.",
    ).optional(),
}).strict();
