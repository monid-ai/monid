import { z } from "zod";

/**
 * linkedin/jobs/search 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/linkedin/jobs/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zLinkedinJobsSearchOptions = z.strictObject({
    "keywords": z.string().min(1).max(500).describe(
        'The words of the search, as typed in LinkedIn\'s search box: a title, a skill, a company\'s name. LinkedIn\'s search reads in them what its filters no longer offer: "remote", "hybrid", "senior", "internship", "contract". Every job of the place when left out. Example: "Data Engineer".',
    ).optional(),
    "location": z.union([z.string(), z.number().int()]).describe(
        'Where the jobs are: a place as LinkedIn names it in its location box (United States; Austin, Texas, United States; San Francisco Bay Area), Worldwide, or a place\'s id on LinkedIn, a number (103644278, the United States). Default: "Worldwide". Examples: "United States", "Austin, Texas, United States".',
    ).optional(),
    "distance_miles": z.union([
        z.literal(5),
        z.literal(10),
        z.literal(25),
        z.literal(50),
        z.literal(100),
    ]).describe(
        "How far around a city the jobs can be, in miles; LinkedIn's own is 25. Nothing to a country. Default: 25.",
    ).optional(),
    "posted_within_seconds": z.number().int().min(1).max(31536000).describe(
        "The jobs posted in this many seconds before now: 86400 for the past 24 hours, 604800 the past week, 2592000 the past month, as LinkedIn's Date posted filter, or any other (3600, the past hour). Any time when left out. Example: 86400.",
    ).optional(),
    "company_ids": z.array(
        z.union([
            z.string().regex(new RegExp("^\\d{1,12}$")),
            z.number().int(),
        ]),
    ).min(1).max(10).describe(
        "The jobs of these companies only, by their id on LinkedIn (1586, Amazon): the `company.id` of a job read with lobstr#linkedin/jobs/get. Example: [1586].",
    ).optional(),
    "easy_apply": z.boolean().describe(
        "True for the jobs you apply to on LinkedIn itself (Easy Apply) only. Default: false.",
    ).optional(),
    "under_10_applicants": z.boolean().describe(
        "True for the jobs fewer than 10 people applied to only. Default: false.",
    ).optional(),
    "page": z.number().int().min(1).max(100).describe(
        "The page to start at, 10 jobs a page; `next` goes on from there, to page 100. Default: 1.",
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});
