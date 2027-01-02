import { z } from "zod";

/** GET /jobs/naukri/search query params, mirrored from
 *  https://feedrows.com/openapi.json (2026-12-30). */
export const zJobsNaukriSearchQueryParams = z.object({
    keywords: z.string().min(1).max(200).describe(
        "Words to search for: a job title, skill or company (`data " +
            "analyst`). `keywords` or `location` is required for the first " +
            "page (or `url`); later pages need only `cursor`.",
    ).optional(),
    location: z.string().min(1).max(200).describe(
        "A city or state in India (`pune`, `Bangalore`, `Delhi NCR`).",
    ).optional(),
    experience: z.string().min(1).max(20).describe(
        "Years of experience the job asks for (0 to 30), or `fresher`.",
    ).optional(),
    date_posted: z.string().min(1).max(20).describe(
        "Posted within this many days: `1`, `3`, `7`, `15` or `30` (or " +
            "`day`, `week`, `month`, `any`).",
    ).optional(),
    work_mode: z.string().min(1).max(100).describe(
        "Work modes, comma-separated: `office`, `remote`, `hybrid`, " +
            "`temporary_wfh`.",
    ).optional(),
    remote: z.boolean().describe("Remote jobs only. Default False.").optional(),
    salary: z.string().min(1).max(200).describe(
        "Salary bands in lakhs a year, comma-separated: `0to3`, `3to6`, " +
            "`6to10`, `10to15`, `15to25`, `25to50`, `50to75`, `75to100`, " +
            "`100to500`.",
    ).optional(),
    sort: z.enum(["relevance", "date"]).describe(
        "`relevance` (the default) or `date` (newest first).",
    ).optional(),
    posted_by: z.enum(["company", "consultant"]).describe(
        "Only jobs posted by a `company` or by a `consultant`.",
    ).optional(),
    limit: z.number().int().min(1).max(100).describe(
        "Jobs per page, 1 to 100. Default 20.",
    ).optional(),
    url: z.string().min(1).max(2000).describe(
        "A Naukri search link " +
            "(`https://www.naukri.com/data-analyst-jobs-in-pune`), with its " +
            "filters.",
    ).optional(),
    cursor: z.string().min(1).max(4000).describe(
        "The `next_cursor` of the previous page, exactly as returned. " +
            "Leave it out for the first page; it carries the whole search, so " +
            "send it alone.",
    ).optional(),
}).strict();
